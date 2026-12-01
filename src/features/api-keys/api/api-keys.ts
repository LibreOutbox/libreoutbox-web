"use client";

import { api, type Schema } from "@/lib/api/openapi";
import { useApiList } from "@/lib/api/swr";
import type { Permission } from "@/lib/auth/permissions";

export type ApiKey = Schema<"ApiKeyResponse">;

export const API_KEYS_PATH = "/api/v1/api-keys";

export function useApiKeys(query: { page: number; size: number }) {
  return useApiList("/api/v1/api-keys", { query });
}

export function createApiKey(body: { name: string; scopes: Permission[]; expiresAt?: string }) {
  return api.post("/api/v1/api-keys", { body });
}

export function revokeApiKey(id: string) {
  return api.delete("/api/v1/api-keys/{id}", { params: { id } });
}

export function apiKeyStatus(key: ApiKey, now = new Date()): "ACTIVE" | "REVOKED" | "EXPIRED" {
  if (key.revokedAt) {
    return "REVOKED";
  }

  return key.expiresAt && new Date(key.expiresAt).getTime() <= now.getTime() ? "EXPIRED" : "ACTIVE";
}
