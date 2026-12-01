"use client";

import { api, type Schema } from "@/lib/api/openapi";
import { useApi, useApiInfiniteList, useApiList } from "@/lib/api/swr";

import type { ContactInput } from "./types";

export const CONTACTS_PATH = "/api/v1/contacts";

/** Sortable fields of `GET /contacts` (the server's allow-list). */
export const CONTACT_SORT_FIELDS = ["createdAt", "email"] as const;

/**
 * Offset-paged without a total: contacts grow without bound, so the server does not count them.
 * Pass `null` to skip the request (for example while a picker is closed).
 */
export function useContacts(
  query: {
    page: number;
    size: number;
    q?: string;
    subscribed?: boolean;
    sort?: string[];
  } | null,
) {
  return useApiList(query ? "/api/v1/contacts" : null, { query: query ?? undefined });
}

/** Pass `null` to skip the request. */
export function useContact(id: string | null) {
  return useApi(id ? "/api/v1/contacts/{id}" : null, { params: { id: id ?? "" } });
}

/** The contact's timeline, newest first; cursor-paged with "Load more". */
export function useContactActivity(id: string) {
  return useApiInfiniteList("/api/v1/contacts/{id}/activity", {
    params: { id },
    query: { size: 25 },
  });
}

export function createContact(input: ContactInput) {
  return api.post("/api/v1/contacts", { body: input });
}

export function updateContact(id: string, input: Schema<"UpdateContactRequest">) {
  return api.patch("/api/v1/contacts/{id}", { params: { id }, body: input });
}

export function deleteContact(id: string) {
  return api.delete("/api/v1/contacts/{id}", { params: { id } });
}
