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

export const BREVO: FeedbackInstructions = {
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

export const RESEND: FeedbackInstructions = {
  title: "Configure the Resend webhook",
  steps: [
    "In Resend, open Webhooks and add a webhook with the URL below as its endpoint.",
    "Select the events: email.delivered, email.delivery_delayed, email.bounced, email.complained, email.failed, email.suppressed, email.opened and email.clicked.",
    "Create the webhook, then copy its signing secret (it starts with whsec_).",
    "In LibreOutbox, edit this provider and paste it as the webhook signing secret.",
    "Send a test and check that a delivered event appears on the message.",
  ],
  note: "Until the signing secret is saved, LibreOutbox rejects Resend's webhook calls. Resend retries them for about a day.",
  docsPage: DOCS_PAGES.resend,
};

export const AWS_SES: FeedbackInstructions = {
  title: "Connect Amazon SNS",
  steps: [
    "In your Amazon SES configuration set, choose your Standard SNS topic as the event destination. Select Deliveries, Delivery delays, Hard bounces, Complaints, Rejects, Opens and Clicks.",
    "In Amazon SNS, set the topic’s signature version to 2. Create an HTTPS subscription with the URL below and leave raw message delivery off.",
    "Check that the subscription becomes Confirmed. LibreOutbox verifies and confirms it automatically.",
    "Set a longer delivery retry policy on the subscription to cover rate limits and outages. Attach a Standard SQS dead-letter queue and monitor it for undelivered events.",
    "Send a tracked email to yourself and check its timeline under Messages.",
  ],
  note: "Keep this URL private. If you issue a new URL, replace the SNS subscription.",
  docsPage: DOCS_PAGES.awsSes,
};

export const GENERIC: FeedbackInstructions = {
  title: "Configure the provider webhook",
  steps: [
    "Open the webhook or event notification settings of your email provider.",
    "Paste the URL below and enable delivery, bounce, complaint, open, click and unsubscribe events.",
    "Save, then send a test email to check that events arrive on the message.",
  ],
};
