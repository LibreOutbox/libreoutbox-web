import type { MessageEventType, MessageStatus } from "../api/messages";

/** What a message status means for the person reading the log. */
export const STATUS_DESCRIPTIONS: Record<MessageStatus, string> = {
  QUEUED: "Waiting to be rendered and handed to the provider (also between retries).",
  SENT: "Accepted by the provider. Delivery, opens and bounces are reported as lifecycle events.",
  FAILED: "Will not be sent: rendering failed, the provider refused it or retries ran out.",
  SUPPRESSED: "Not sent because the address is suppressed or unsubscribed from marketing email.",
  CANCELLED: "Cancelled before it was sent.",
};

export const EVENT_DESCRIPTIONS: Record<MessageEventType, string> = {
  QUEUED: "Accepted by LibreOutbox.",
  SENT: "Handed to the provider.",
  FAILED: "Sending failed permanently.",
  SUPPRESSED: "Skipped because of a suppression or the contact's subscription.",
  CANCELLED: "Cancelled before sending.",
  DELIVERED: "The provider reported delivery to the recipient's mail server.",
  DEFERRED: "The receiving server delayed the email; the provider keeps retrying.",
  OPENED: "The email was opened.",
  CLICKED: "A link in the email was clicked.",
  BOUNCED: "The email bounced.",
  COMPLAINED: "The recipient marked the email as spam. The address is now suppressed.",
  UNSUBSCRIBED: "The recipient unsubscribed.",
};

/** An open the mail app made by loading images before anyone read the email. */
export const AUTOMATED_OPEN_DESCRIPTION =
  "The mail app loaded the tracking image before the email was read.";

/** What a lifecycle event means, telling prefetched opens apart from opens by a person. */
export function eventDescription(event: { type: MessageEventType; automated: boolean }): string {
  if (event.type === "OPENED" && event.automated) {
    return AUTOMATED_OPEN_DESCRIPTION;
  }

  return EVENT_DESCRIPTIONS[event.type];
}

type CodeInfo = { title: string; hint: string; renderError?: boolean };

const CODES: Record<string, CodeInfo> = {
  RENDER_MISSING_VARIABLE: {
    title: "A template variable was missing",
    hint: 'The template uses a plain {{variable}} that this contact or the send data does not have. Use {{default path "fallback"}} or {{#if path}} for optional values, or send the data.',
    renderError: true,
  },
  RENDER_ITERATION_LIMIT_EXCEEDED: {
    title: "A loop ran too many times",
    hint: "An {{#each}} loop exceeded the renderer's iteration budget. Send smaller lists.",
    renderError: true,
  },
  RENDER_FAILED: {
    title: "The template could not be rendered",
    hint: "Preview the template with the same data to see the problem.",
    renderError: true,
  },
  TEMPLATE_INVALID: {
    title: "The published template is no longer valid",
    hint: "It was published before the current template rules (for example as Mustache). Open it, fix the problems and publish again.",
    renderError: true,
  },
  CONTENT_TOO_LARGE: {
    title: "The rendered email is too large",
    hint: "Reduce the template or the data that is rendered into it.",
    renderError: true,
  },
  RENDERER_UNAVAILABLE: {
    title: "Waiting for the template renderer",
    hint: "The renderer service is unavailable. The message stays queued and is retried without using up attempts.",
  },
  PROVIDER_UNAVAILABLE: {
    title: "The provider is unavailable",
    hint: "The provider was disabled or deleted. Enable it or choose another provider, then send again.",
  },
  PROVIDER_TYPE_UNAVAILABLE: {
    title: "The provider type is not installed",
    hint: "This server does not support the provider's type. Use a provider of an installed type.",
  },
  HARD_BOUNCE: {
    title: "Hard bounce",
    hint: "The address does not accept email. It has been suppressed.",
  },
  PROVIDER_REJECTED: {
    title: "Rejected after acceptance",
    hint: "The provider accepted the email but then refused to deliver it, for example after a content or virus check. Check the timeline and the provider's account.",
  },
  SOFT_BOUNCE: {
    title: "Soft bounce",
    hint: "A temporary delivery problem (for example a full mailbox). Repeated soft bounces suppress the address.",
  },
  SUPPRESSED: {
    title: "Suppressed address",
    hint: "The address is on the suppression list. Remove it there to send again.",
  },
  UNSUBSCRIBED: {
    title: "Unsubscribed",
    hint: "The contact unsubscribed from marketing email.",
  },
  UNSUBSCRIBE_ATTRIBUTE_INVALID: {
    title: "The unsubscribe link could not be built",
    hint: "The workspace's unsubscribe link uses a contact attribute that this contact lacks or that is not a usable text value. Set the attribute on the contact, then send again.",
  },
  MESSAGE_EXPIRED: {
    title: "Expired before sending",
    hint: "The email was still queued when its deadline (expiresAt) passed, so it was cancelled before reaching the provider.",
  },
};

/** Explains an `errorCode`; unknown codes keep the code itself as title. */
export function describeErrorCode(code: string): CodeInfo {
  return (
    CODES[code] ??
    (code.startsWith("RENDER_")
      ? { title: "The template could not be rendered", hint: code, renderError: true }
      : { title: code, hint: "See the delivery attempts for details." })
  );
}
