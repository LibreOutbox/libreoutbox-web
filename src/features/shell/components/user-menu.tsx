"use client";

import { ChevronsUpDown, Info, LogOut, UserRound } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { logout } from "@/features/auth/api/auth-mutations";
import { useSystemVersions } from "@/features/system/api/versions";
import type { Me } from "@/lib/auth/session-schema";

function initials(name: string, email: string) {
  const source = name.trim() || email;

  return source
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export function UserMenu({ user }: { user: Me["user"] }) {
  const { setOpenMobile } = useSidebar();
  const { isAvailable: hasVersions } = useSystemVersions();

  async function signOut() {
    try {
      await logout();
    } catch {
      toast.error("Could not sign out cleanly; your session will expire on its own.");
    }

    // A full page load (not a client navigation) drops every cached tenant response from memory.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- intentional hard reload
    window.location.assign("/login");
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton size="lg" aria-label="Account menu">
              <Avatar className="size-8 rounded-md">
                <AvatarFallback className="rounded-md text-xs">
                  {initials(user.displayName, user.email)}
                </AvatarFallback>
              </Avatar>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-medium">{user.displayName}</span>
                <span className="truncate text-xs text-muted-foreground">{user.email}</span>
              </div>
              <ChevronsUpDown className="ml-auto" aria-hidden />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-56" align="end" side="top">
            <DropdownMenuLabel className="truncate text-xs text-muted-foreground">
              {user.email}
            </DropdownMenuLabel>
            <DropdownMenuItem asChild>
              <Link
                href="/account"
                onClick={() => {
                  setOpenMobile(false);
                }}
              >
                <UserRound aria-hidden />
                Account
              </Link>
            </DropdownMenuItem>
            {hasVersions ? (
              <DropdownMenuItem asChild>
                <Link
                  href="/about"
                  onClick={() => {
                    setOpenMobile(false);
                  }}
                >
                  <Info aria-hidden />
                  About LibreOutbox
                </Link>
              </DropdownMenuItem>
            ) : null}
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => void signOut()}>
              <LogOut aria-hidden />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
