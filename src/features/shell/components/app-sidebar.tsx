"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";
import { hasPermission } from "@/lib/auth/permissions";
import type { Me, WorkspaceMembership } from "@/lib/auth/session-schema";

import {
  FOOTER_NAV_ITEMS,
  isActivePath,
  NAV_GROUPS,
  SETTINGS_NAV_ITEM,
  type NavItem,
} from "../lib/navigation";
import { SidebarBrand } from "./sidebar-brand";
import { UserMenu } from "./user-menu";
import { WorkspaceSwitcher } from "./workspace-switcher";

type AppSidebarProps = { me: Me; workspace: WorkspaceMembership };

export function AppSidebar({ me, workspace }: AppSidebarProps) {
  const pathname = usePathname();
  const { isMobile, setOpenMobile } = useSidebar();
  const visible = (item: NavItem) => hasPermission(workspace.role, item.permission);

  function renderItem(item: NavItem) {
    const active = isActivePath(pathname, item.href);

    return (
      <SidebarMenuItem key={item.href}>
        <SidebarMenuButton asChild isActive={active} tooltip={item.title}>
          <Link
            href={item.href}
            aria-current={active ? "page" : undefined}
            onClick={() => {
              if (isMobile) {
                setOpenMobile(false);
              }
            }}
          >
            <item.icon aria-hidden />
            <span>{item.title}</span>
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
    );
  }

  return (
    <Sidebar collapsible="icon" aria-label="Main navigation">
      {/* Same height as the site header, so their bottom borders line up. */}
      <div className="flex h-12 shrink-0 items-center border-b border-sidebar-border px-2">
        <SidebarBrand />
      </div>
      <SidebarHeader>
        <WorkspaceSwitcher workspaces={me.workspaces} current={workspace} />
      </SidebarHeader>
      <SidebarContent>
        {NAV_GROUPS.map((group) => {
          const items = group.items.filter(visible);

          return items.length > 0 ? (
            <SidebarGroup key={group.label}>
              <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>{items.map(renderItem)}</SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ) : null;
        })}
        <SidebarGroup className="mt-auto">
          <SidebarGroupContent>
            <SidebarMenu>
              {[...FOOTER_NAV_ITEMS, SETTINGS_NAV_ITEM].filter(visible).map(renderItem)}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <UserMenu user={me.user} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
