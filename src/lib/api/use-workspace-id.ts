"use client";

import { useSyncExternalStore } from "react";

import { getWorkspaceId, subscribeWorkspaceId } from "./workspace-store";

function getServerSnapshot() {
  return null;
}

/** The selected workspace id; re-renders when the user switches workspace. */
export function useWorkspaceId(): string | null {
  return useSyncExternalStore(subscribeWorkspaceId, getWorkspaceId, getServerSnapshot);
}
