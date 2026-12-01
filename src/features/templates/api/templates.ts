"use client";

import { api, type Schema } from "@/lib/api/openapi";
import { useApi, useApiList } from "@/lib/api/swr";

/** Revision lists are offset pages; the sheets page through them. */
export const REVISIONS_PAGE_SIZE = 20;

import type { TemplateInput, TemplatePreviewRequest, TemplateUpdate } from "./types";

export const TEMPLATES_PATH = "/api/v1/templates";

export function templatePath(id: string) {
  return `${TEMPLATES_PATH}/${encodeURIComponent(id)}`;
}

export const TEMPLATE_SORT_FIELDS = ["createdAt", "key"] as const;

/** Pass `null` to skip the request (for example while a dialog is closed). */
export function useTemplates(
  query: { page: number; size: number; category?: string; q?: string; sort?: string[] } | null = {
    page: 0,
    size: 100,
  },
) {
  return useApiList(query ? "/api/v1/templates" : null, {
    query: query
      ? {
          ...query,
          category: (query.category || undefined) as TemplateInput["category"] | undefined,
        }
      : undefined,
  });
}

export function useTemplate(id: string) {
  return useApi("/api/v1/templates/{id}", { params: { id } }, { revalidateOnFocus: false });
}

export function useTemplateRevisions(id: string | null, page = 0) {
  return useApiList(id ? "/api/v1/templates/{id}/revisions" : null, {
    params: { id: id ?? "" },
    query: { page, size: REVISIONS_PAGE_SIZE },
  });
}

export function useTemplateRevision(id: string, revisionId: string | null) {
  return useApi(revisionId ? "/api/v1/templates/{id}/revisions/{revisionId}" : null, {
    params: { id, revisionId: revisionId ?? "" },
  });
}

export function createTemplate(input: TemplateInput) {
  return api.post("/api/v1/templates", { body: input });
}

export function updateTemplate(id: string, input: TemplateUpdate) {
  return api.patch("/api/v1/templates/{id}", { params: { id }, body: input });
}

export function deleteTemplate(id: string) {
  return api.delete("/api/v1/templates/{id}", { params: { id } });
}

export function publishTemplate(id: string) {
  return api.post("/api/v1/templates/{id}/publish", { params: { id } });
}

export function previewTemplate(id: string, body: TemplatePreviewRequest, signal?: AbortSignal) {
  return api.post("/api/v1/templates/{id}/preview", { params: { id }, body, signal });
}

export function sendTemplateTest(id: string, body: Schema<"TestTemplateRequest">) {
  return api.post("/api/v1/templates/{id}/test", { params: { id }, body });
}
