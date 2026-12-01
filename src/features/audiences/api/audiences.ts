"use client";

import useSWR from "swr";

import { api, type Schema } from "@/lib/api/openapi";
import { useApi, useApiList } from "@/lib/api/swr";
import { useWorkspaceId } from "@/lib/api/use-workspace-id";
import type { Predicate } from "@/lib/predicates/types";

export type Audience = Schema<"AudienceResponse">;
export type AudienceInput = Schema<"CreateAudienceRequest">;
export type AudienceEstimate = Schema<"AudienceEstimateResponse">;
export type AudienceContact = Schema<"AudienceContactResponse">;

export const AUDIENCES_PATH = "/api/v1/audiences";

export function audiencePath(id: string) {
  return `${AUDIENCES_PATH}/${encodeURIComponent(id)}`;
}

export const AUDIENCE_SORT_FIELDS = ["createdAt", "key"] as const;

export function useAudiences(
  query: {
    page: number;
    size: number;
    includeArchived?: boolean;
    q?: string;
    sort?: string[];
  } = { page: 0, size: 100 },
) {
  return useApiList("/api/v1/audiences", { query });
}

export function useAudience(id: string | null) {
  return useApi(id ? "/api/v1/audiences/{id}" : null, { params: { id: id ?? "" } });
}

/** Cursor-paged: evaluating the audience scans contacts, so the list is never counted. */
export function useAudienceContacts(id: string, cursor: string) {
  return useApiList("/api/v1/audiences/{id}/contacts", {
    params: { id },
    query: { size: 20, ...(cursor ? { cursor } : {}) },
  });
}

export function estimateAudience(definition: Predicate) {
  return api.post("/api/v1/audiences/estimate", { body: { definition } });
}

/** Live estimate for a definition; pass null to skip (for example while the definition is invalid). */
export function useAudienceEstimate(definition: Predicate | null) {
  const workspaceId = useWorkspaceId();
  const serialized = definition ? JSON.stringify(definition) : null;

  return useSWR<AudienceEstimate, Error>(
    workspaceId && serialized ? ["audience-estimate", workspaceId, serialized] : null,
    () => estimateAudience(definition ?? {}),
    { revalidateOnFocus: false, keepPreviousData: true },
  );
}

export function createAudience(input: AudienceInput) {
  return api.post("/api/v1/audiences", { body: input });
}

export function updateAudience(id: string, input: Schema<"UpdateAudienceRequest">) {
  return api.patch("/api/v1/audiences/{id}", { params: { id }, body: input });
}

export function deleteAudience(id: string) {
  return api.delete("/api/v1/audiences/{id}", { params: { id } });
}
