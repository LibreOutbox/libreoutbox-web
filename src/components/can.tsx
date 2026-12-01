"use client";

import type { ReactNode } from "react";

import type { Permission } from "@/lib/auth/permissions";
import { usePermissions } from "@/lib/auth/use-current-workspace";

/** Renders children only when the current role has the permission (UI only; the API enforces it). */
export function Can({
  permission,
  children,
  fallback = null,
}: {
  permission: Permission;
  children: ReactNode;
  fallback?: ReactNode;
}) {
  const { can } = usePermissions();

  return can(permission) ? children : fallback;
}
