"use client";

import useSWR from "swr";

import { api } from "@/lib/api/openapi";

import { meSchema, type Me } from "./session-schema";

export const SESSION_KEY = ["/api/v1/auth/me"] as const;

async function fetchMe(): Promise<Me> {
  return meSchema.parse(await api.get("/api/v1/auth/me", { workspaceScoped: false }));
}

/** The signed-in user and their workspaces. A `401` redirects to the login page. */
export function useSession() {
  return useSWR<Me, Error>(SESSION_KEY, fetchMe, {
    revalidateOnFocus: true,
    shouldRetryOnError: false,
  });
}
