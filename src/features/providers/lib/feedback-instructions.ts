import { DOCS_PAGES } from "@/lib/docs";

/**
 * Provider-specific steps for configuring delivery feedback webhooks. Where the documentation has a
 * page for the provider (for Brevo `providers/brevo/`), `docsPage` links to it.
 */
export type FeedbackInstructions = {
  title: string;
  steps: string[];
  note?: string;
  /** A page of the documentation site (see `DOCS_PAGES`) with the full setup guide. */
  docsPage?: string;
};

const BREVO: FeedbackInstructions = {
  title: "Configure the Brevo webhook",
  steps: [
    "In Brevo, open Transactional → Settings → Webhooks and add a new webhook.",
    "Paste the URL below as the webhook URL.",
    "Select the events: delivered, deferred, soft bounce, hard bounce, invalid email, blocked, spam, opened, proxy open, click and unsubscribed.",
    "If you set a webhook token on this provider, choose bearer token authentication in Brevo and enter the same token.",
    "Save. Deliveries, bounces, complaints, opens and clicks now appear on each message.",
  ],
  note: "Brevo does not sign webhooks: the secret URL (and the optional token) prove the calls come from Brevo.",
  docsPage: DOCS_PAGES.brevo,
};

const GENERIC: FeedbackInstructions = {
  title: "Configure the provider webhook",
  steps: [
    "Open the webhook or event notification settings of your email provider.",
    "Paste the URL below and enable delivery, bounce, complaint, open, click and unsubscribe events.",
    "Save, then send a test email to check that events arrive on the message.",
  ],
};

export function feedbackInstructions(type: string): FeedbackInstructions {
  return type === "BREVO" ? BREVO : GENERIC;
}
