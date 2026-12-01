"use client";

import useSWR from "swr";

import { api, type Schema } from "@/lib/api/openapi";
import { useWorkspaceId } from "@/lib/api/use-workspace-id";
import type { Role } from "@/lib/auth/permissions";

export type Member = Schema<"MemberResponse">;
export type Invitation = Schema<"InvitationResponse">;

export function membersPrefix(workspaceId: string) {
  return `/api/v1/workspaces/${encodeURIComponent(workspaceId)}`;
}

type MemberPage = Schema<"PageResponseMemberResponse">;
type InvitationPage = Schema<"PageResponseInvitationResponse">;

export const MEMBERS_PAGE_SIZE = 20;

export function useMembers(page = 0) {
  const workspaceId = useWorkspaceId();
  const query = { page, size: MEMBERS_PAGE_SIZE };
  const result = useSWR<MemberPage, Error>(
    workspaceId ? [`${membersPrefix(workspaceId)}/members`, workspaceId, query] : null,
    () =>
      api.get("/api/v1/workspaces/{workspaceId}/members", {
        params: { workspaceId: workspaceId ?? "" },
        query,
        workspaceId,
      }),
    { keepPreviousData: true },
  );

  return { ...result, workspaceId };
}

/** Only admins can list invitations; pass `enabled = false` for other roles. */
export function useInvitations(enabled = true, page = 0) {
  const workspaceId = useWorkspaceId();
  const query = { page, size: MEMBERS_PAGE_SIZE };
  const result = useSWR<InvitationPage, Error>(
    workspaceId && enabled
      ? [`${membersPrefix(workspaceId)}/invitations`, workspaceId, query]
      : null,
    () =>
      api.get("/api/v1/workspaces/{workspaceId}/invitations", {
        params: { workspaceId: workspaceId ?? "" },
        query,
        workspaceId,
      }),
    { keepPreviousData: true },
  );

  return { ...result, workspaceId };
}

export function updateMemberRole(workspaceId: string, userId: string, role: Role) {
  return api.patch("/api/v1/workspaces/{workspaceId}/members/{userId}", {
    params: { workspaceId, userId },
    body: { role },
    workspaceId,
  });
}

export function removeMember(workspaceId: string, userId: string) {
  return api.delete("/api/v1/workspaces/{workspaceId}/members/{userId}", {
    params: { workspaceId, userId },
    workspaceId,
  });
}

export function createInvitation(workspaceId: string, body: { email: string; role: Role }) {
  return api.post("/api/v1/workspaces/{workspaceId}/invitations", {
    params: { workspaceId },
    body,
    workspaceId,
  });
}

export function revokeInvitation(workspaceId: string, invitationId: string) {
  return api.delete("/api/v1/workspaces/{workspaceId}/invitations/{invitationId}", {
    params: { workspaceId, invitationId },
    workspaceId,
  });
}
