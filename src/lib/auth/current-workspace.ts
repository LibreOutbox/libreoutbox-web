import type { WorkspaceMembership } from "./session-schema";

/**
 * Picks the workspace to work in: the stored selection when the user is still a member, otherwise
 * the first membership. Returns null when the user has no workspace yet.
 */
export function resolveCurrentWorkspace(
  workspaces: readonly WorkspaceMembership[],
  storedId: string | null,
): WorkspaceMembership | null {
  return workspaces.find((workspace) => workspace.id === storedId) ?? workspaces[0] ?? null;
}
