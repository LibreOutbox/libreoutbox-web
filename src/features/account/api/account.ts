import { api } from "@/lib/api/openapi";
import { meSchema, type Me } from "@/lib/auth/session-schema";

export async function updateProfile(body: { displayName: string }): Promise<Me> {
  return meSchema.parse(await api.patch("/api/v1/auth/me", { body, workspaceScoped: false }));
}

export function changePassword(body: { currentPassword: string; newPassword: string }) {
  return api.post("/api/v1/auth/password", {
    body,
    workspaceScoped: false,
    redirectOnUnauthorized: false,
  });
}
