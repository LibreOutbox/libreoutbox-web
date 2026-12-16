"use client";

import { api, type Schema } from "@/lib/api/openapi";
import { useApi, useApiList, usePolledApi } from "@/lib/api/swr";

export type Message = Schema<"MessageResponse">;
export type MessageDetail = Schema<"MessageDetailResponse">;
export type MessageStatus = Message["status"];
export type MessageEvent = Schema<"MessageEventResponse">;
export type MessageEventType = MessageEvent["type"];
export type DeliveryAttempt = Schema<"DeliveryAttemptResponse">;
export type SendMessageInput = Schema<"SendMessageRequest">;
export type MessageOrigin = Message["origin"];
export type MessagePreview = Schema<"MessagePreviewResponse">;
export type MessagePreviewLink = Schema<"MessagePreviewLinkResponse">;

/** Statuses offered as filters. */
export const MESSAGE_STATUSES = [
  "QUEUED",
  "SENT",
  "FAILED",
  "SUPPRESSED",
  "CANCELLED",
] as const satisfies readonly MessageStatus[];

export const MESSAGE_ORIGINS = [
  "API",
  "SEQUENCE",
  "CAMPAIGN",
  "TEST",
] as const satisfies readonly MessageOrigin[];

export const MESSAGES_PATH = "/api/v1/messages";

/** Filters of `GET /messages`; every one is an exact match on an indexed column. */
export type MessageFilters = {
  /** Message id, idempotency key, provider message id, origin reference or recipient address. */
  q?: string;
  status?: string;
  origin?: string;
  contactId?: string;
  campaignId?: string;
  templateKey?: string;
  /** Creation time bounds (ISO-8601 instants). */
  from?: string;
  to?: string;
};

/** Messages, newest first; cursor-paged and never counted (messages grow with every send). */
export function useMessages(query: MessageFilters & { size: number; cursor?: string }) {
  // Empty filters (cleared inputs) are left out of the request and of the cache key.
  const params = Object.fromEntries(
    Object.entries(query).filter(
      ([, value]: [string, string | number | undefined]) => Boolean(value) || value === 0,
    ),
  ) as typeof query;

  return useApiList(
    "/api/v1/messages",
    {
      query: {
        ...params,
        status: params.status as MessageStatus | undefined,
        origin: params.origin as MessageOrigin | undefined,
      },
    },
    // Only the newest page changes; older pages are refreshed by navigating back to them.
    { refreshInterval: query.cursor ? 0 : 15_000 },
  );
}

/**
 * The sent message rendered again without tracking. `410 MESSAGE_CONTENT_EXPIRED` (content purged
 * after the retention period, contact erased or template deleted) and `503` (renderer down) are
 * shown in place; neither is retried automatically.
 */
export function useMessagePreview(id: string) {
  return useApi(
    "/api/v1/messages/{id}/preview",
    { params: { id } },
    { revalidateOnFocus: false, shouldRetryOnError: false },
  );
}

/** How long after sending the detail page keeps polling for provider events. */
export const SENT_POLL_WINDOW_MS = 60 * 60 * 1000;

/**
 * Polls queued messages quickly and recently sent ones slowly: delivery events usually arrive within
 * minutes. Older messages refresh when the user returns to the tab instead.
 */
export function messageRefreshInterval(
  message: Pick<MessageDetail, "status" | "sentAt"> | undefined,
  now = Date.now(),
): number {
  if (message?.status === "QUEUED") {
    return 3000;
  }

  const sentAt = message?.sentAt ? Date.parse(message.sentAt) : Number.NaN;
  const recent = now - sentAt < SENT_POLL_WINDOW_MS;

  return message?.status === "SENT" && recent ? 15_000 : 0;
}

export function useMessage(id: string) {
  return usePolledApi("/api/v1/messages/{id}", { params: { id } }, (latest) =>
    messageRefreshInterval(latest),
  );
}

export function sendMessage(input: SendMessageInput) {
  return api.post("/api/v1/messages", { body: input });
}

/** Cancels a queued message. */
export function cancelMessage(id: string) {
  return api.post("/api/v1/messages/{id}/cancel", { params: { id } });
}

export function recipientOf(message: Pick<Message, "recipient" | "contactId">): string {
  return message.recipient ?? message.contactId ?? "Erased contact";
}
