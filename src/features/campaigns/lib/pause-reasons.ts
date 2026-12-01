import type { Campaign } from "../api/campaigns";

type PauseReason = NonNullable<Campaign["pauseReason"]>;

/** Why a campaign stopped sending, and what to do about it. */
export const PAUSE_REASONS: Record<PauseReason, { title: string; hint: string }> = {
  MANUAL: {
    title: "paused by a person",
    hint: "Resume when you are ready; recipients not yet sent to are kept.",
  },
  BOUNCE_RATE: {
    title: "too many hard bounces",
    hint: "The hard-bounce rate exceeded the guardrail. Check the audience for stale addresses before resuming; you can raise the limit when resuming.",
  },
  COMPLAINT_RATE: {
    title: "too many spam complaints",
    hint: "Recipients marked the email as spam above the guardrail. Review the content and audience before resuming.",
  },
  TEMPLATE_UNAVAILABLE: {
    title: "the template is unavailable",
    hint: "The template was deleted or its published revision no longer renders. Fix and publish it, then resume.",
  },
  PROVIDER_UNAVAILABLE: {
    title: "the provider is unavailable",
    hint: "The provider was disabled or deleted. Enable it or choose another provider, then resume.",
  },
  USAGE_LIMIT_REACHED: {
    title: "the usage limit was reached",
    hint: "The workspace's sending allowance is used up. Resume once more allowance is available.",
  },
};
