"use client";

import { api, type Schema } from "@/lib/api/openapi";
import { useApi, useApiList } from "@/lib/api/swr";

export type Provider = Schema<"ProviderResponse">;
export type ProviderStatus = Provider["status"];
export type ProviderType = Schema<"ProviderTypeResponse">;
export type ProviderSetting = Schema<"ProviderSettingResponse">;
export type ProviderTestResult = Schema<"ProviderTestResponse">;
export type CreateProviderInput = Schema<"CreateProviderRequest">;
export type UpdateProviderInput = Schema<"UpdateProviderRequest">;

export const PROVIDERS_PATH = "/api/v1/providers";

/** A workspace has a handful of providers; one page of the maximum size holds them all. */
export function useProviders() {
  return useApiList("/api/v1/providers", { query: { page: 0, size: 100 } });
}

export function useProvider(id: string | null) {
  return useApi(id ? "/api/v1/providers/{id}" : null, { params: { id: id ?? "" } });
}

/** Provider types this workspace may configure, with their setting fields. */
export function useProviderTypes() {
  return useApi("/api/v1/providers/types", undefined, { revalidateOnFocus: false });
}

export function createProvider(input: CreateProviderInput) {
  return api.post("/api/v1/providers", { body: input });
}

/** `type` cannot change after creation, so it is never sent on update. */
export function updateProvider(id: string, input: UpdateProviderInput) {
  return api.patch("/api/v1/providers/{id}", { params: { id }, body: input });
}

export function deleteProvider(id: string) {
  return api.delete("/api/v1/providers/{id}", { params: { id } });
}

export function testProvider(id: string, to: string) {
  return api.post("/api/v1/providers/{id}/test", { params: { id }, body: { to } });
}

export function makeDefaultProvider(id: string) {
  return api.post("/api/v1/providers/{id}/default", { params: { id } });
}

/** Issues a new provider webhook URL (shown once); the previous URL stops working. */
export function rotateFeedbackUrl(id: string) {
  return api.post("/api/v1/providers/{id}/feedback-url", { params: { id } });
}
