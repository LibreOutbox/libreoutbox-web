import type { Permission } from "@/lib/auth/permissions";

export type SettingsItem = { href: string; label: string; permission: Permission };

/** Workspace settings pages and the permission each one needs. */
export const SETTINGS_ITEMS: readonly SettingsItem[] = [
  { href: "/settings", label: "General", permission: "workspace:read" },
  { href: "/settings/members", label: "Members", permission: "workspace:read" },
  { href: "/settings/mcp", label: "MCP connections", permission: "workspace:read" },
  { href: "/settings/api-keys", label: "API keys", permission: "api-keys:manage" },
  { href: "/settings/webhooks", label: "Webhooks", permission: "webhooks:manage" },
  { href: "/settings/audit-log", label: "Audit log", permission: "audit:read" },
];

/** The settings page at `pathname`, if it is one. */
export function settingsItemFor(pathname: string): SettingsItem | undefined {
  return SETTINGS_ITEMS.find((item) => item.href === pathname);
}
