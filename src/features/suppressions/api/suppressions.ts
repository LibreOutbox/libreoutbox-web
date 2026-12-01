"use client";

import { api, type Schema } from "@/lib/api/openapi";
import { useApiList } from "@/lib/api/swr";

export const SUPPRESSION_REASONS = ["HARD_BOUNCE", "SOFT_BOUNCE", "COMPLAINT", "MANUAL"] as const;
export type Suppression = Schema<"SuppressionResponse">;
export type SuppressionReason = Suppression["reason"];

export const SUPPRESSIONS_PATH = "/api/v1/suppressions";

export const SUPPRESSION_SORT_FIELDS = ["suppressedAt"] as const;

/** Offset-paged without a total; `q` matches the start of the address. */
export function useSuppressions(query: {
  page: number;
  size: number;
  q?: string;
  sort?: string[];
}) {
  return useApiList("/api/v1/suppressions", { query });
}

export function createSuppression(body: Schema<"CreateSuppressionRequest">) {
  return api.post("/api/v1/suppressions", { body });
}

export function deleteSuppression(id: string) {
  return api.delete("/api/v1/suppressions/{id}", { params: { id } });
}
