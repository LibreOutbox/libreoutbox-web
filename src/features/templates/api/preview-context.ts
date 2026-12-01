"use client";

import { api } from "@/lib/api/openapi";
import { useApi } from "@/lib/api/swr";

import type { PreviewContextUpdate } from "./types";

export function previewContextPath(templateId: string) {
  return `/api/v1/templates/${encodeURIComponent(templateId)}/preview-context`;
}

export function templateVariablesPath(templateId: string) {
  return `/api/v1/templates/${encodeURIComponent(templateId)}/variables`;
}

/** The contact and sample data the workspace previews this template with (shared by its editors). */
export function usePreviewContext(templateId: string | null) {
  return useApi(
    templateId ? "/api/v1/templates/{id}/preview-context" : null,
    { params: { id: templateId ?? "" } },
    { revalidateOnFocus: false },
  );
}

/** Replaces the stored preview context. */
export function savePreviewContext(templateId: string, body: PreviewContextUpdate) {
  return api.put("/api/v1/templates/{id}/preview-context", { params: { id: templateId }, body });
}

/**
 * Paths and types of the variables available for the contact (default: the stored context's) and
 * the saved sample data. Revalidate it after saving the preview context.
 */
export function useTemplateVariables(templateId: string | null, contactId: string | null) {
  return useApi(
    templateId ? "/api/v1/templates/{id}/variables" : null,
    { params: { id: templateId ?? "" }, query: contactId ? { contactId } : {} },
    { revalidateOnFocus: false, keepPreviousData: true },
  );
}
