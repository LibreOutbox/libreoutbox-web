"use client";

import { useEffect, type ReactNode } from "react";

import { ErrorState } from "@/components/error-state";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { useWorkspaceId } from "@/lib/api/use-workspace-id";
import { setWorkspaceId } from "@/lib/api/workspace-store";
import { resolveCurrentWorkspace } from "@/lib/auth/current-workspace";
import { useSession } from "@/lib/auth/use-session";

import { AppSidebar } from "./app-sidebar";
import { NoWorkspaceScreen } from "./no-workspace-screen";
import { SiteHeader } from "./site-header";

type AppShellProps = {
  children: ReactNode;
  search?: ReactNode;
  /** Installation-wide notice above the header, composed in by the route layout. */
  notice?: ReactNode;
};

/**
 * Authenticated layout. Loads the session (a 401 redirects to the login page), keeps the selected
 * workspace valid and renders the sidebar shell.
 */
export function AppShell({ children, search, notice }: AppShellProps) {
  const { data: me, error, mutate } = useSession();
  const storedId = useWorkspaceId();
  const workspace = me ? resolveCurrentWorkspace(me.workspaces, storedId) : null;

  useEffect(() => {
    if (me && workspace && workspace.id !== storedId) {
      setWorkspaceId(workspace.id);
    }
  }, [me, workspace, storedId]);

  if (error && !me) {
    return (
      <main className="mx-auto max-w-lg p-10">
        <ErrorState
          error={error}
          title="Could not load your session"
          onRetry={() => void mutate()}
        />
      </main>
    );
  }

  if (!me || (workspace && workspace.id !== storedId)) {
    return <ShellSkeleton />;
  }

  if (!workspace) {
    return <NoWorkspaceScreen me={me} />;
  }

  return (
    <SidebarProvider>
      <AppSidebar me={me} workspace={workspace} />
      <SidebarInset>
        {notice}
        <SiteHeader search={search} />
        {/* Full width: tables, canvases and editors use the whole screen; form pages cap their own
            form column at a readable width. */}
        <div className="w-full min-w-0 flex-1 px-4 py-4 md:px-6 md:py-6 2xl:px-10">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}

function ShellSkeleton() {
  return (
    <div className="flex min-h-svh" aria-busy="true" aria-label="Loading">
      <div className="hidden w-64 border-r p-4 md:block">
        <Skeleton className="mb-6 h-10" />
        {Array.from({ length: 8 }, (_, index) => (
          <Skeleton key={index} className="mb-2 h-7" />
        ))}
      </div>
      <div className="flex-1 p-8">
        <Skeleton className="mb-6 h-8 w-48" />
        <Skeleton className="h-64" />
      </div>
    </div>
  );
}
