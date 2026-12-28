"use client";

import { Info } from "lucide-react";

import { CopyButton } from "@/components/copy-button";
import { DocsLink } from "@/components/docs-link";
import { EmptyState } from "@/components/empty-state";
import { ErrorState } from "@/components/error-state";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { isApiError } from "@/lib/api/errors";
import { useSession } from "@/lib/auth/use-session";
import { DOCS_PAGES } from "@/lib/docs";
import { formatDateTime } from "@/lib/format";

import { useSystemVersions, type SystemVersions } from "../api/versions";
import { componentStatuses, versionDetails } from "../lib/versions";
import { VersionsTable } from "./versions-table";

/** Says how current the "Latest" column is. */
function updateCheckText({ updateCheckEnabled, updatesCheckedAt }: SystemVersions): string {
  if (!updateCheckEnabled) {
    return "This installation does not check for updates.";
  }

  return updatesCheckedAt
    ? `Checked for updates ${formatDateTime(updatesCheckedAt)}.`
    : "The latest versions could not be loaded. LibreOutbox tries again within an hour.";
}

export function AboutPage() {
  const { data: me } = useSession();
  const { data, dashboardVersion, error, isAvailable, isLoading, mutate } = useSystemVersions();
  const statuses =
    isAvailable && data && dashboardVersion !== null
      ? componentStatuses(data, dashboardVersion)
      : null;
  // Servers older than the endpoint answer 404: there is nothing to retry.
  const failure = isApiError(error) && error.status === 404 ? undefined : error;

  return (
    <>
      <PageHeader
        title="About LibreOutbox"
        description="The versions this installation runs."
        actions={
          statuses ? <CopyButton value={versionDetails(statuses)} label="Copy details" /> : null
        }
      />
      <div className="max-w-3xl">
        {!me || isLoading ? (
          <Skeleton className="h-48" />
        ) : statuses && data ? (
          <Card>
            <CardContent className="grid gap-4">
              <VersionsTable components={statuses} />
              <p className="text-sm text-muted-foreground">
                {updateCheckText(data)}{" "}
                <DocsLink page={DOCS_PAGES.upgrades} className="underline underline-offset-4">
                  How to upgrade
                </DocsLink>
              </p>
            </CardContent>
          </Card>
        ) : failure ? (
          <ErrorState
            error={failure}
            title="Could not load the versions"
            onRetry={() => void mutate()}
          />
        ) : (
          <EmptyState
            icon={Info}
            title="Versions are not available"
            description="Only workspace owners and admins can see them, and whoever runs this installation can turn them off."
          />
        )}
      </div>
    </>
  );
}
