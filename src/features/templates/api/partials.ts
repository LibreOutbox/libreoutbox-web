"use client";

import { api } from "@/lib/api/openapi";
import { useApi, useApiList } from "@/lib/api/swr";

import { REVISIONS_PAGE_SIZE } from "./templates";
import type { PartialInput, PartialUpdate } from "./types";

export const PARTIALS_PATH = "/api/v1/partials";

export function partialPath(id: string) {
  return `${PARTIALS_PATH}/${encodeURIComponent(id)}`;
}

export function usePartials(
  query: { page: number; size: number; sort?: string[] } | null = { page: 0, size: 100 },
) {
  return useApiList(query ? "/api/v1/partials" : null, { query: query ?? undefined });
}

export function usePartial(id: string) {
  return useApi("/api/v1/partials/{id}", { params: { id } }, { revalidateOnFocus: false });
}

export function usePartialRevisions(id: string | null, page = 0) {
  return useApiList(id ? "/api/v1/partials/{id}/revisions" : null, {
    params: { id: id ?? "" },
    query: { page, size: REVISIONS_PAGE_SIZE },
  });
}

export function usePartialRevision(id: string, revisionId: string | null) {
  return useApi(revisionId ? "/api/v1/partials/{id}/revisions/{revisionId}" : null, {
    params: { id, revisionId: revisionId ?? "" },
  });
}

export function createPartial(input: PartialInput) {
  return api.post("/api/v1/partials", { body: input });
}

export function updatePartial(id: string, input: PartialUpdate) {
  return api.patch("/api/v1/partials/{id}", { params: { id }, body: input });
}

export function deletePartial(id: string) {
  return api.delete("/api/v1/partials/{id}", { params: { id } });
}
