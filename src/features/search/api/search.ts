"use client";

import { type Schema } from "@/lib/api/openapi";
import { useApi } from "@/lib/api/swr";

export type SearchHit = Schema<"SearchHitResponse">;
export type SearchHitType = SearchHit["type"];
export type SearchResult = Schema<"SearchResponse">;

/** Hits per type; the server allows at most 10. */
export const SEARCH_LIMIT = 5;

/**
 * Quick search across contacts, messages, events and resources. Pass the debounced query; an empty
 * query requests nothing. The server leaves out types the user may not read.
 */
export function useQuickSearch(query: string) {
  const q = query.trim();

  return useApi(
    q ? "/api/v1/search" : null,
    { query: { q, limit: SEARCH_LIMIT } },
    { keepPreviousData: true, revalidateOnFocus: false },
  );
}
