"use client";

import { useWorkspaceId } from "@/lib/api/use-workspace-id";

import { resolveCurrentWorkspace } from "./current-workspace";
import { hasPermission, type Permission } from "./permissions";
import { useSession } from "./use-session";

/** The workspace membership the user is currently working in (null while loading or when none). */
export function useCurrentWorkspace() {
  const { data: me } = useSession();
  const storedId = useWorkspaceId();

  if (!me) {
    return null;
  }

  return resolveCurrentWorkspace(me.workspaces, storedId);
}

/** Permission checks for the current role. Only for showing or hiding UI: the API enforces access. */
export function usePermissions() {
  const workspace = useCurrentWorkspace();
  const role = workspace?.role ?? null;

  return {
    role,
    can: (permission: Permission) => hasPermission(role, permission),
  };
}
