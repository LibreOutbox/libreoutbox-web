"use client";

import type { Schema } from "@/lib/api/openapi";
import { useApi } from "@/lib/api/swr";
import { usePermissions } from "@/lib/auth/use-current-workspace";
import { getDashboardVersion } from "@/lib/dashboard-version";

export type SystemVersions = Schema<"SystemVersionsResponse">;
export type SystemComponent = Schema<"ComponentVersionResponse">["component"];

export const SYSTEM_VERSIONS_PATH = "/api/v1/system/versions";

/**
 * The component versions for owners and admins. Makes no request when the dashboard's versions are
 * turned off or the role may not see them. `isAvailable` is false in those cases, when the server's
 * versions are turned off, and with servers older than this endpoint (404).
 *
 * The versions change only with a deployment, so they are not fetched again on focus or reconnect.
 */
export function useSystemVersions() {
  const { can } = usePermissions();
  const dashboardVersion = getDashboardVersion();
  const isRequested = dashboardVersion !== null && can("system:read");
  const { data, error, isLoading, mutate } = useApi(
    isRequested ? SYSTEM_VERSIONS_PATH : null,
    undefined,
    { revalidateOnFocus: false, revalidateOnReconnect: false, shouldRetryOnError: false },
  );

  return {
    data,
    dashboardVersion,
    error,
    isAvailable: isRequested && data?.enabled === true,
    isLoading,
    mutate,
  };
}
