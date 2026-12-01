import { z } from "zod";

import { API_KEY_SCOPES, type Permission } from "@/lib/auth/permissions";

export const apiKeySchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(100, "Use at most 100 characters."),
  scopes: z
    .array(z.enum(API_KEY_SCOPES as [Permission, ...Permission[]]))
    .min(1, "Choose at least one scope."),
  expiresAt: z
    .string()
    .refine(
      (value) => !value || new Date(`${value}T23:59:59`).getTime() > Date.now(),
      "Choose a future date.",
    ),
});

export type ApiKeyValues = z.infer<typeof apiKeySchema>;

/** Scope groups for the checkbox list. */
export function groupScopes(
  scopes: readonly Permission[],
): { resource: string; scopes: Permission[] }[] {
  const groups = new Map<string, Permission[]>();

  for (const scope of scopes) {
    const resource = scope.split(":")[0] ?? scope;
    groups.set(resource, [...(groups.get(resource) ?? []), scope]);
  }

  return [...groups.entries()].map(([resource, grouped]) => ({ resource, scopes: grouped }));
}

/** Sensible starting point for a server integration: send email and track events. */
export const DEFAULT_SCOPES: Permission[] = [
  "messages:send",
  "events:write",
  "contacts:write",
  "contacts:read",
];

/** End of the chosen local day, as an ISO timestamp. */
export function expiryToIso(date: string): string | undefined {
  return date ? new Date(`${date}T23:59:59`).toISOString() : undefined;
}
