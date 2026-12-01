"use client";

import { type Schema } from "@/lib/api/openapi";
import { useApiList } from "@/lib/api/swr";

export type AuditEvent = Schema<"AuditEventResponse">;

/** Cursor-paged, newest first (the audit log only grows). */
export function useAuditEvents(query: { cursor: string; size: number }) {
  return useApiList("/api/v1/audit-events", {
    query: { size: query.size, ...(query.cursor ? { cursor: query.cursor } : {}) },
  });
}
