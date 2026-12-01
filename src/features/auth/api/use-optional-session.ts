"use client";

import useSWR from "swr";

import { isApiError } from "@/lib/api/errors";
import { api } from "@/lib/api/openapi";
import { meSchema, type Me } from "@/lib/auth/session-schema";
import { SESSION_KEY } from "@/lib/auth/use-session";

async function fetchOptionalMe(): Promise<Me | null> {
  try {
    return meSchema.parse(
      await api.get("/api/v1/auth/me", { workspaceScoped: false, redirectOnUnauthorized: false }),
    );
  } catch (error) {
    if (isApiError(error) && error.status === 401) {
      return null;
    }

    throw error;
  }
}

/** The session on public pages: null when signed out, without redirecting to the login page. */
export function useOptionalSession() {
  return useSWR<Me | null, Error>([...SESSION_KEY, "optional"], fetchOptionalMe, {
    shouldRetryOnError: false,
  });
}
