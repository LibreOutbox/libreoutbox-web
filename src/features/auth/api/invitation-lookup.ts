"use client";

import useSWR from "swr";

import { api, type Schema } from "@/lib/api/openapi";

export type InvitationLookup = Schema<"InvitationLookupResponse">;

const LOOKUP_PATH = "/api/v1/invitations/lookup";

/** Whether an SWR key belongs to an invitation lookup. */
export function isLookupKey(key: unknown): boolean {
  return Array.isArray(key) && key[0] === LOOKUP_PATH;
}

/**
 * The pending invitation behind a link token (public: the token is the credential). The server
 * answers 404 for unknown, expired, revoked and used tokens alike.
 */
export function useInvitationLookup(token: string | null) {
  return useSWR<InvitationLookup, Error>(
    token ? [LOOKUP_PATH, token] : null,
    () =>
      api.post("/api/v1/invitations/lookup", {
        body: { token: token ?? "" },
        workspaceScoped: false,
        redirectOnUnauthorized: false,
      }),
    { revalidateOnFocus: false, shouldRetryOnError: false },
  );
}
