"use client";

import useSWR from "swr";
import { z } from "zod";

import { api } from "@/lib/api/openapi";

export const setupStatusSchema = z.object({
  setupRequired: z.boolean(),
  signupEnabled: z.boolean().default(false),
});

export type SetupStatus = z.infer<typeof setupStatusSchema>;

export const SETUP_STATUS_KEY = ["/api/v1/setup/status"] as const;

async function fetchSetupStatus(): Promise<SetupStatus> {
  return setupStatusSchema.parse(
    await api.get("/api/v1/setup/status", {
      workspaceScoped: false,
      redirectOnUnauthorized: false,
    }),
  );
}

/** Whether first-run setup is still required and whether self sign-up is enabled. */
export function useSetupStatus() {
  return useSWR<SetupStatus, Error>(SETUP_STATUS_KEY, fetchSetupStatus, {
    revalidateOnFocus: false,
  });
}
