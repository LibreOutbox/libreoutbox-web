"use client";

import { api, type Schema } from "@/lib/api/openapi";
import { useApiList } from "@/lib/api/swr";

export type WebhookEndpoint = Schema<"WebhookEndpointResponse">;
export type WebhookEndpointInput = Schema<"CreateWebhookEndpointRequest">;

export const WEBHOOKS_PATH = "/api/v1/webhook-endpoints";

/** Pass `enabled = false` to skip loading (for example for roles without webhooks:read). */
export const WEBHOOK_SORT_FIELDS = ["createdAt", "key"] as const;

export function useWebhookEndpoints(
  enabled = true,
  query: { page: number; size: number; q?: string; sort?: string[] } = { page: 0, size: 100 },
) {
  return useApiList(enabled ? "/api/v1/webhook-endpoints" : null, { query });
}

export function createWebhookEndpoint(input: WebhookEndpointInput) {
  return api.post("/api/v1/webhook-endpoints", { body: input });
}

export function updateWebhookEndpoint(id: string, input: Schema<"UpdateWebhookEndpointRequest">) {
  return api.patch("/api/v1/webhook-endpoints/{id}", { params: { id }, body: input });
}

export function deleteWebhookEndpoint(id: string) {
  return api.delete("/api/v1/webhook-endpoints/{id}", { params: { id } });
}
