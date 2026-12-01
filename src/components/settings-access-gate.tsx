"use client";

import { Lock } from "lucide-react";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { EmptyState } from "@/components/empty-state";
import { settingsItemFor } from "@/config/settings-navigation";
import { usePermissions } from "@/lib/auth/use-current-workspace";

/**
 * Shows a settings page only to roles that may use it, so a page opened by its URL explains the
 * missing access instead of failing requests. UI only: the API enforces every permission.
 */
export function SettingsAccessGate({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { role, can } = usePermissions();
  const item = settingsItemFor(pathname);

  if (!role || !item || can(item.permission)) {
    return children;
  }

  return (
    <EmptyState
      icon={Lock}
      title={`You cannot open ${item.label}`}
      description="Your role in this workspace does not include it. Ask a workspace owner or admin if you need access."
    />
  );
}
