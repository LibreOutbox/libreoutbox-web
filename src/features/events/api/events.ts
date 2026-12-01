"use client";

import { api, type Schema } from "@/lib/api/openapi";
import { useApiList } from "@/lib/api/swr";

export type TrackedEvent = Schema<"EventResponse">;
export type TrackEventInput = Schema<"TrackEventRequest">;
export type TrackEventResult = Schema<"EventAcceptedResponse">;

export const EVENTS_PATH = "/api/v1/events";

/** Cursor-paged by occurrence time; `q` is an exact event id, client event id or correlation key. */
export function useEvents(query: {
  cursor: string;
  size: number;
  name?: string;
  contactId?: string;
  q?: string;
}) {
  const { cursor, ...rest } = query;

  return useApiList(
    "/api/v1/events",
    { query: { ...rest, ...(cursor ? { cursor } : {}) } },
    // Only the newest page changes; older pages stay as they are.
    { refreshInterval: cursor ? 0 : 15_000 },
  );
}

export function trackEvent(input: TrackEventInput) {
  return api.post("/api/v1/events", { body: input });
}
