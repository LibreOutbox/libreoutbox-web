"use client";

import { Check, ChevronsUpDown, Plus } from "lucide-react";
import { useRouter } from "next/navigation";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar";
import { setWorkspaceId } from "@/lib/api/workspace-store";
import { ROLE_LABELS } from "@/lib/auth/permissions";
import type { WorkspaceMembership } from "@/lib/auth/session-schema";

import { CreateWorkspaceDialog } from "./create-workspace-dialog";

type WorkspaceSwitcherProps = {
  workspaces: readonly WorkspaceMembership[];
  current: WorkspaceMembership;
};

function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word.charAt(0).toUpperCase())
      .join("") || "?"
  );
}

export function WorkspaceSwitcher({ workspaces, current }: WorkspaceSwitcherProps) {
  const router = useRouter();

  function switchTo(workspace: WorkspaceMembership) {
    if (workspace.id === current.id) {
      return;
    }

    setWorkspaceId(workspace.id);
    // Detail pages belong to the previous workspace; start from the dashboard.
    router.push("/");
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              aria-label={`Workspace: ${current.name}. Switch workspace`}
            >
              <div className="flex aspect-square size-8 items-center justify-center rounded-md bg-brand text-xs font-semibold text-brand-foreground">
                {initials(current.name)}
              </div>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-semibold">{current.name}</span>
                <span className="truncate text-xs text-muted-foreground">
                  {ROLE_LABELS[current.role]}
                </span>
              </div>
              <ChevronsUpDown className="ml-auto" aria-hidden />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-64" align="start">
            <DropdownMenuLabel className="text-xs text-muted-foreground">
              Workspaces
            </DropdownMenuLabel>
            {workspaces.map((workspace) => (
              <DropdownMenuItem
                key={workspace.id}
                onSelect={() => {
                  switchTo(workspace);
                }}
              >
                <span className="flex size-6 items-center justify-center rounded border text-[10px] font-semibold">
                  {initials(workspace.name)}
                </span>
                <span className="flex-1 truncate">{workspace.name}</span>
                {workspace.id === current.id ? <Check aria-label="Current workspace" /> : null}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <CreateWorkspaceDialog
              trigger={
                <DropdownMenuItem
                  onSelect={(event) => {
                    event.preventDefault();
                  }}
                >
                  <Plus aria-hidden />
                  Create workspace
                </DropdownMenuItem>
              }
            />
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
