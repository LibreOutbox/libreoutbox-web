import { z } from "zod";

import { emailSchema } from "@/lib/auth/session-schema";

import type { Campaign, CampaignInput } from "../api/campaigns";

export const MAX_TEST_RECIPIENTS = 10;

function parseObject(text: string): Record<string, unknown> | null {
  if (!text.trim()) {
    return {};
  }

  try {
    const parsed = JSON.parse(text) as unknown;

    return typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

const percentField = z
  .string()
  .trim()
  .refine(
    (value) => value === "" || (/^\d+(\.\d+)?$/.test(value) && Number(value) <= 100),
    "Enter a percentage from 0 to 100, or leave empty.",
  );

function percent(ratio: number | undefined): string {
  return ratio === undefined ? "" : String(Math.round(ratio * 10_000) / 100);
}

export const campaignFormSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(200, "Use at most 200 characters."),
  templateId: z.string().min(1, "Choose a marketing template."),
  audienceId: z.string().min(1, "Choose an audience."),
  providerId: z.string(),
  data: z
    .string()
    .refine(
      (text) => parseObject(text) !== null,
      'Enter a JSON object, for example {"coupon": "NOV10"}.',
    ),
  maxSendsPerMinute: z
    .number({ error: "Enter a number." })
    .int("Use a whole number.")
    .min(1, "At least 1 per minute.")
    .max(100_000, "At most 100,000 per minute."),
  /** Guardrails as percentages (the API takes ratios); empty keeps the server default. */
  maxHardBouncePercent: percentField,
  maxComplaintPercent: percentField,
  minimumSubmitted: z
    .string()
    .trim()
    .refine(
      (value) =>
        value === "" || (/^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= 1_000_000),
      "Enter a whole number from 1 to 1,000,000, or leave empty.",
    ),
});

export type CampaignFormValues = z.infer<typeof campaignFormSchema>;

export function toCampaignFormValues(campaign?: Campaign): CampaignFormValues {
  return {
    name: campaign?.name ?? "",
    templateId: campaign?.templateId ?? "",
    audienceId: campaign?.audienceId ?? "",
    providerId: campaign?.providerId ?? "",
    data:
      campaign?.data && Object.keys(campaign.data).length > 0
        ? JSON.stringify(campaign.data, null, 2)
        : "",
    maxSendsPerMinute: campaign?.maxSendsPerMinute ?? 60,
    maxHardBouncePercent: percent(campaign?.guardrails.maxHardBounceRate),
    maxComplaintPercent: percent(campaign?.guardrails.maxComplaintRate),
    minimumSubmitted: campaign ? String(campaign.guardrails.minimumSubmitted) : "",
  };
}

export function toCampaignInput(values: CampaignFormValues): CampaignInput {
  return {
    name: values.name,
    templateId: values.templateId,
    audienceId: values.audienceId,
    ...(values.providerId ? { providerId: values.providerId } : {}),
    data: parseObject(values.data) ?? {},
    maxSendsPerMinute: values.maxSendsPerMinute,
    ...guardrailsOf(values),
  };
}

function guardrailsOf(values: CampaignFormValues): Pick<CampaignInput, "guardrails"> {
  const guardrails = {
    ...(values.maxHardBouncePercent
      ? { maxHardBounceRate: Number(values.maxHardBouncePercent) / 100 }
      : {}),
    ...(values.maxComplaintPercent
      ? { maxComplaintRate: Number(values.maxComplaintPercent) / 100 }
      : {}),
    ...(values.minimumSubmitted ? { minimumSubmitted: Number(values.minimumSubmitted) } : {}),
  };

  return Object.keys(guardrails).length > 0 ? { guardrails } : {};
}

/** Splits a comma, space or newline separated list of addresses. */
export function parseRecipients(text: string): string[] {
  return text
    .split(/[\s,;]+/)
    .map((email) => email.trim())
    .filter(Boolean);
}

/** Up to 10 valid addresses. */
export const testRecipientsSchema = z.object({
  emails: z.string().superRefine((text, context) => {
    const emails = parseRecipients(text);

    if (emails.length === 0) {
      context.addIssue({ code: "custom", message: "Enter at least one address." });
    } else if (emails.length > MAX_TEST_RECIPIENTS) {
      context.addIssue({
        code: "custom",
        message: `Send to at most ${MAX_TEST_RECIPIENTS} addresses at a time.`,
      });
    } else {
      const invalid = emails.filter((email) => !emailSchema.safeParse(email).success);

      if (invalid.length > 0) {
        context.addIssue({ code: "custom", message: `Not a valid address: ${invalid.join(", ")}` });
      }
    }
  }),
});

/** Launch confirmation: the typed count must equal the current estimate. */
export function createLaunchSchema(expected: number) {
  return z
    .object({
      confirmCount: z
        .string()
        .trim()
        .refine(
          (value) => value.replace(/[,\s]/g, "") === String(expected),
          `Type ${expected} to confirm.`,
        ),
      schedule: z.enum(["now", "later"]),
      scheduledAt: z.string(),
    })
    .superRefine((values, context) => {
      if (values.schedule !== "later") {
        return;
      }

      const date = new Date(values.scheduledAt);

      if (!values.scheduledAt || Number.isNaN(date.getTime())) {
        context.addIssue({
          code: "custom",
          path: ["scheduledAt"],
          message: "Choose a date and time.",
        });
      } else if (date.getTime() <= Date.now()) {
        context.addIssue({
          code: "custom",
          path: ["scheduledAt"],
          message: "Choose a time in the future.",
        });
      }
    });
}

export type LaunchValues = z.infer<ReturnType<typeof createLaunchSchema>>;
