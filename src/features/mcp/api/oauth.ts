"use client";

import useSWR from "swr";

import { api, type Schema } from "@/lib/api/openapi";
import { useApi, useApiList } from "@/lib/api/swr";

export type OAuthGrant = Schema<"OAuthGrantResponse">;
export type ConnectedClient = Schema<"ConnectedClientResponse">;
export type OAuthClient = Schema<"OAuthClientSummaryResponse">;
export type AuthorizationRequest = Schema<"AuthorizationRequestResponse">;
export type AuthorizationDecision = Schema<"AuthorizationDecisionRequest">;
export type WorkspaceAccessRemoved = Schema<"OAuthWorkspaceAccessRemovedResponse">;

export const OAUTH_PATH = "/api/v1/oauth";
export const MY_GRANTS_PATH = "/api/v1/auth/me/oauth-grants";

/** Connected MCP clients of the workspace (needs `api-keys:manage`). */
export function useConnectedClients(enabled: boolean) {
  return useApi(enabled ? "/api/v1/oauth/clients" : null);
}

/** Connections with access to the workspace, optionally of one app (needs `api-keys:manage`). */
export function useWorkspaceGrants(enabled: boolean, query: { page: number; clientId?: string }) {
  return useApiList(enabled ? "/api/v1/oauth/grants" : null, {
    query: { page: query.page, size: 20, ...(query.clientId ? { clientId: query.clientId } : {}) },
  });
}

/** Removes the current workspace from one connection; its other workspaces keep access. */
export function removeWorkspaceFromGrant(id: string) {
  return api.delete("/api/v1/oauth/grants/{id}", { params: { id } });
}

/** Removes the current workspace from every connection. */
export function removeWorkspaceFromAllGrants() {
  return api.delete("/api/v1/oauth/grants");
}

/** Removes the current workspace from every connection of one app. */
export function removeWorkspaceFromClient(id: string) {
  return api.delete("/api/v1/oauth/clients/{id}", { params: { id } });
}

/** The signed-in user's own grants across workspaces (no workspace header). */
export function useMyGrants(page: number) {
  return useSWR<Schema<"PageResponseOAuthGrantResponse">, Error>([MY_GRANTS_PATH, page], () =>
    api.get("/api/v1/auth/me/oauth-grants", { query: { page, size: 20 }, workspaceScoped: false }),
  );
}

/** Replaces the workspaces one of the user's connections may use. */
export function updateMyGrantWorkspaces(id: string, workspaceIds: string[]) {
  return api.put("/api/v1/auth/me/oauth-grants/{id}/workspaces", {
    params: { id },
    body: { workspaceIds },
    workspaceScoped: false,
  });
}

/** Revokes one of the user's connections in every workspace. */
export function revokeMyGrant(id: string) {
  return api.delete("/api/v1/auth/me/oauth-grants/{id}", {
    params: { id },
    workspaceScoped: false,
  });
}

export function useAuthorizationRequest(handle: string | null) {
  return useSWR<AuthorizationRequest, Error>(
    handle ? ["/api/v1/oauth/authorization-requests", handle] : null,
    () =>
      api.get("/api/v1/oauth/authorization-requests/{handle}", {
        params: { handle: handle ?? "" },
        workspaceScoped: false,
        redirectOnUnauthorized: false,
      }),
    { revalidateOnFocus: false, shouldRetryOnError: false },
  );
}

export function decideAuthorization(handle: string, body: AuthorizationDecision) {
  return api.post("/api/v1/oauth/authorization-requests/{handle}/decision", {
    params: { handle },
    body,
    workspaceScoped: false,
  });
}
