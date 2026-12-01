import { type OAuthGrant, type WorkspaceAccessRemoved } from "../api/oauth";

/** The app of a grant; the client summary is null when the client registration no longer exists. */
export function grantAppName(grant: Pick<OAuthGrant, "client">): string {
  return grant.client?.name || grant.client?.clientId || "Removed app";
}

/** Who authorized a grant; name and email are null when the user account no longer exists. */
export function grantUserName(grant: Pick<OAuthGrant, "user">): string {
  return grant.user.displayName || grant.user.email || "Removed user";
}

/** The toast after removing this workspace from connections, e.g. "Removed from 2 connections". */
export function describeRemoval(result: WorkspaceAccessRemoved): string {
  if (result.connections === 0) {
    return "No connection had access to this workspace";
  }

  const connections =
    result.connections === 1 ? "1 connection" : `${String(result.connections)} connections`;
  const revoked =
    result.revoked === 0
      ? ""
      : result.revoked === 1
        ? " (1 had no other workspace and was disconnected)"
        : ` (${String(result.revoked)} had no other workspace and were disconnected)`;

  return `Removed this workspace from ${connections}${revoked}`;
}

export function workspaceCount(count: number): string {
  return count === 1 ? "1 workspace" : `${String(count)} workspaces`;
}
