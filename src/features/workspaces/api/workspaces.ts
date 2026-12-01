"use client";

import useSWR from "swr";

import { api, type Schema } from "@/lib/api/openapi";

export type Workspace = Schema<"WorkspaceResponse">;
/** The workspace's email link templates; a nullish field means the default link. */
export type EmailLinks = Schema<"EmailLinksResponse">;
/** The default link templates (LibreOutbox's own endpoints), used where `EmailLinks` sets none. */
export type EmailLinkDefaults = Schema<"EmailLinkDefaultsResponse">;
/**
 * Changed link templates: an omitted field is unchanged, an empty string resets it to the default.
 * The server also accepts `null` as a reset, but the request schema does not mark the fields
 * nullable, so the dashboard always resets with `""`.
 */
export type EmailLinksUpdate = Schema<"UpdateEmailLinksRequest">;

export function workspacePath(id: string) {
  return `/api/v1/workspaces/${encodeURIComponent(id)}`;
}

/** Workspace details (name, timezone) for the given id. */
export function useWorkspace(id: string | null) {
  return useSWR<Workspace, Error>(id ? [workspacePath(id), id] : null, () =>
    api.get("/api/v1/workspaces/{id}", { params: { id: id ?? "" }, workspaceId: id }),
  );
}

export function createWorkspace(body: Schema<"CreateWorkspaceRequest">) {
  return api.post("/api/v1/workspaces", { body, workspaceScoped: false });
}

export function updateWorkspace(id: string, body: Schema<"UpdateWorkspaceRequest">) {
  return api.patch("/api/v1/workspaces/{id}", { params: { id }, body, workspaceId: id });
}

export function deleteWorkspace(id: string) {
  return api.delete("/api/v1/workspaces/{id}", { params: { id }, workspaceId: id });
}
