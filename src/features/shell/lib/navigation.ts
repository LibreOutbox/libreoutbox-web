import {
  Activity,
  Ban,
  FileCode2,
  Gauge,
  Inbox,
  Megaphone,
  Mailbox,
  Settings,
  Users,
  UsersRound,
  Route,
  type LucideIcon,
} from "lucide-react";

import type { Permission } from "@/lib/auth/permissions";

export type NavItem = { title: string; href: string; icon: LucideIcon; permission: Permission };
export type NavGroup = { label: string; items: NavItem[] };

export const NAV_GROUPS: NavGroup[] = [
  {
    label: "Overview",
    items: [{ title: "Dashboard", href: "/", icon: Gauge, permission: "stats:read" }],
  },
  {
    label: "Audience",
    items: [
      { title: "Contacts", href: "/contacts", icon: Users, permission: "contacts:read" },
      { title: "Audiences", href: "/audiences", icon: UsersRound, permission: "audiences:read" },
      { title: "Suppressions", href: "/suppressions", icon: Ban, permission: "contacts:read" },
    ],
  },
  {
    label: "Messaging",
    items: [
      { title: "Templates", href: "/templates", icon: FileCode2, permission: "templates:read" },
      { title: "Sequences", href: "/sequences", icon: Route, permission: "sequences:read" },
      { title: "Campaigns", href: "/campaigns", icon: Megaphone, permission: "campaigns:read" },
    ],
  },
  {
    label: "Activity",
    items: [
      { title: "Messages", href: "/messages", icon: Inbox, permission: "messages:read" },
      { title: "Events", href: "/events", icon: Activity, permission: "events:read" },
    ],
  },
];

/** Shown at the bottom of the sidebar, above Settings. */
export const FOOTER_NAV_ITEMS: NavItem[] = [
  { title: "Providers", href: "/providers", icon: Mailbox, permission: "providers:read" },
];

export const SETTINGS_NAV_ITEM: NavItem = {
  title: "Settings",
  href: "/settings",
  icon: Settings,
  permission: "workspace:read",
};

/** Whether a nav item is the current section (`/contacts/123` activates Contacts; `/` only matches itself). */
export function isActivePath(pathname: string, href: string): boolean {
  if (href === "/") {
    return pathname === "/";
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}
