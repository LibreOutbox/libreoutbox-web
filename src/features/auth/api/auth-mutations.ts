import { api, type Schema } from "@/lib/api/openapi";
import { meSchema, type Me } from "@/lib/auth/session-schema";

const AUTH_OPTIONS = { workspaceScoped: false, redirectOnUnauthorized: false } as const;

export async function login(body: Schema<"LoginRequest">): Promise<Me> {
  return meSchema.parse(await api.post("/api/v1/auth/login", { body, ...AUTH_OPTIONS }));
}

export async function completeSetup(body: Schema<"SetupRequest">): Promise<Me> {
  return meSchema.parse(await api.post("/api/v1/setup", { body, ...AUTH_OPTIONS }));
}

export async function signUp(body: Schema<"SignupRequest">): Promise<Me> {
  return meSchema.parse(await api.post("/api/v1/auth/signup", { body, ...AUTH_OPTIONS }));
}

/** Returns the caller's workspaces after joining. */
export function acceptInvitation(token: string) {
  return api.post("/api/v1/invitations/accept", { body: { token }, ...AUTH_OPTIONS });
}

/** Creates the account for the invited email and signs in (works even when sign-up is disabled). */
export async function registerWithInvitation(body: Schema<"InvitationSignupRequest">): Promise<Me> {
  return meSchema.parse(await api.post("/api/v1/invitations/register", { body, ...AUTH_OPTIONS }));
}

export async function logout(): Promise<void> {
  await api.post("/api/v1/auth/logout", AUTH_OPTIONS);
}
