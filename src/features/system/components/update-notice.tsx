"use client";

import { ArrowUpCircle, ShieldAlert, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { useSystemVersions } from "../api/versions";
import { readDismissedNotices, writeDismissedNotices } from "../lib/dismissed-notices";
import {
  COMPONENT_LABELS,
  componentStatuses,
  componentsToAnnounce,
  noticeKey,
  type ComponentStatus,
} from "../lib/versions";

function listReleases(components: readonly ComponentStatus[]): string {
  return new Intl.ListFormat("en").format(
    components.map(({ component, latest }) => `${COMPONENT_LABELS[component]} ${latest ?? ""}`),
  );
}

/**
 * A bar above every page while a minor, major or security update is available, for owners and
 * admins. Dismissing it lasts until a newer release, or until a release becomes a security update.
 */
export function UpdateNotice() {
  const { data, dashboardVersion, isAvailable } = useSystemVersions();
  const [dismissed, setDismissed] = useState(readDismissedNotices);

  if (!isAvailable || !data || dashboardVersion === null) {
    return null;
  }

  const updates = componentsToAnnounce(componentStatuses(data, dashboardVersion));
  const keys = updates.map(noticeKey);

  if (keys.every((key) => dismissed.includes(key))) {
    return null;
  }

  const security = updates.filter(({ state }) => state === "SECURITY");
  const other = updates.filter(({ state }) => state !== "SECURITY");
  const isSecurity = security.length > 0;
  const Icon = isSecurity ? ShieldAlert : ArrowUpCircle;

  function dismiss() {
    writeDismissedNotices(keys);
    setDismissed(keys);
  }

  return (
    <aside
      aria-label="Updates"
      className={cn(
        "flex items-center gap-2 border-b px-4 py-1.5 text-sm md:px-6",
        isSecurity ? "bg-destructive/12" : "bg-info/12",
      )}
    >
      <Icon
        className={cn("size-4 shrink-0", isSecurity ? "text-destructive" : "text-info")}
        aria-hidden
      />
      <p className="min-w-0 flex-1">
        <span className="font-medium">
          {isSecurity ? "Security update available" : "Update available"}:
        </span>{" "}
        {listReleases(isSecurity ? security : other)}.{" "}
        {isSecurity && other.length > 0 ? `Also available: ${listReleases(other)}. ` : null}
        <Link href="/about" className="underline underline-offset-4">
          View versions
        </Link>
      </p>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label="Dismiss update notice"
        onClick={dismiss}
      >
        <X aria-hidden />
      </Button>
    </aside>
  );
}
