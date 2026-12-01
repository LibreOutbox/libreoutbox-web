import { z } from "zod";

import { timezoneSchema } from "@/lib/timezones";

import {
  checkEmailLinkTemplate,
  emailLinkErrorMessage,
  type EmailLinkField,
} from "../lib/email-links";

export const workspaceSettingsSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Workspace name is required.")
    .max(100, "Use at most 100 characters."),
  timezone: timezoneSchema,
});

export type WorkspaceSettingsValues = z.infer<typeof workspaceSettingsSchema>;

export const trackingSettingsSchema = z.object({
  tracking: z.object({
    marketingOpens: z.boolean(),
    marketingClicks: z.boolean(),
    transactionalOpens: z.boolean(),
    transactionalClicks: z.boolean(),
  }),
});

export type TrackingSettingsValues = z.infer<typeof trackingSettingsSchema>;

/** A link template; empty means the default link. */
function emailLinkTemplate(field: EmailLinkField) {
  return z.string().superRefine((value, context) => {
    const template = value.trim();
    const code = template ? checkEmailLinkTemplate(field, template) : null;

    if (code) {
      context.addIssue({
        code: "custom",
        message: emailLinkErrorMessage(field, code) ?? "Enter a valid link.",
      });
    }
  });
}

export const emailLinksSchema = z.object({
  links: z.object({
    oneClickUnsubscribeUrl: emailLinkTemplate("oneClickUnsubscribeUrl"),
    unsubscribeUrl: emailLinkTemplate("unsubscribeUrl"),
    openTrackingUrl: emailLinkTemplate("openTrackingUrl"),
    clickTrackingUrl: emailLinkTemplate("clickTrackingUrl"),
    providerFeedbackUrl: emailLinkTemplate("providerFeedbackUrl"),
  }),
});

export type EmailLinksFormValues = z.infer<typeof emailLinksSchema>;
