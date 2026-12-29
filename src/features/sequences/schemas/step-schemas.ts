import { z } from "zod";

import { validateCron } from "@/lib/cron";
import { isValidDuration } from "@/lib/durations";
import { keyValueRowsSchema } from "@/lib/key-value";
import type { Predicate } from "@/lib/predicates/types";
import { EVENT_NAME } from "@/lib/key-format";
import { keySchema } from "@/lib/resource-key";
import { isValidTimezone } from "@/lib/timezones";

import { REENTRY_MODES, WEBHOOK_METHODS } from "../lib/definition";

const durationField = (message: string) => z.string().trim().refine(isValidDuration, message);

export const sendEmailSchema = z.object({ template: z.string().min(1, "Choose a template.") });
export type SendEmailValues = z.infer<typeof sendEmailSchema>;

export const delaySchema = z.object({ duration: durationField("Enter a positive duration.") });
export type DelayValues = z.infer<typeof delaySchema>;

export const waitForEventSchema = z.object({
  event: keySchema(EVENT_NAME, "Enter the event to wait for."),
  timeout: durationField("Enter a positive timeout."),
});
export type WaitForEventValues = z.infer<typeof waitForEventSchema>;

export const conditionSchema = z.object({
  condition: z.custom<Predicate | null>(),
  valid: z.boolean().refine((valid) => valid, "Fix the highlighted conditions."),
});
export type ConditionValues = z.infer<typeof conditionSchema>;

export const webhookSchema = z.object({
  webhook: z.string().min(1, "Choose a webhook endpoint."),
  method: z.enum(WEBHOOK_METHODS),
});
export type WebhookValues = z.infer<typeof webhookSchema>;

export const updateContactSchema = z.object({
  attributes: keyValueRowsSchema,
  subscribed: z.enum(["keep", "true", "false"]),
});
export type UpdateContactValues = z.infer<typeof updateContactSchema>;

export const exitSchema = z.object({
  reason: z.string().trim().max(200, "Use at most 200 characters."),
});
export type ExitValues = z.infer<typeof exitSchema>;

export const stepKeySchema = z.object({ key: z.string().trim() });

export const triggerSchema = z
  .object({
    type: z.enum(["EVENT", "MANUAL", "SCHEDULE"]),
    event: z.string().trim(),
    cron: z.string().trim(),
    timezone: z.string().trim(),
    audienceId: z.string(),
    condition: z.custom<Predicate | null>(),
    conditionValid: z.boolean(),
  })
  .superRefine((values, context) => {
    if (values.type === "EVENT") {
      const message = !values.event
        ? "Enter the event that starts the sequence."
        : EVENT_NAME.pattern.test(values.event)
          ? null
          : EVENT_NAME.rule;

      if (message) {
        context.addIssue({ code: "custom", path: ["event"], message });
      }

      if (!values.conditionValid) {
        context.addIssue({
          code: "custom",
          path: ["conditionValid"],
          message: "Fix the highlighted conditions.",
        });
      }
    }

    if (values.type === "SCHEDULE") {
      const cronError = validateCron(values.cron);

      if (cronError) {
        context.addIssue({ code: "custom", path: ["cron"], message: cronError });
      }

      if (!isValidTimezone(values.timezone)) {
        context.addIssue({
          code: "custom",
          path: ["timezone"],
          message: "Choose a valid timezone.",
        });
      }
    }
  });
export type TriggerValues = z.infer<typeof triggerSchema>;

export const sequenceSettingsSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(200, "Use at most 200 characters."),
  description: z.string().max(1000, "Use at most 1000 characters."),
  reentry: z.enum(REENTRY_MODES),
  maxLifetime: z
    .string()
    .trim()
    .refine(
      (value) => !value || isValidDuration(value),
      "Enter a positive duration or leave empty.",
    ),
});
export type SequenceSettingsValues = z.infer<typeof sequenceSettingsSchema>;
