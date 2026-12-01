"use client";

import { usePermissions } from "@/lib/auth/use-current-workspace";

import { useMyGrants } from "../api/oauth";
import { ConnectInstructions } from "./connect-instructions";
import { MyGrantsCard } from "./my-grants-card";
import { WorkspaceMcpCard } from "./workspace-mcp-card";

/**
 * Settings → MCP connections: own connections, workspace administration and setup steps. Until
 * the user connected an app, the setup steps come first.
 */
export function McpConnectionsPage() {
  const { can } = usePermissions();
  const { data } = useMyGrants(0);
  const firstTime = data?.items.length === 0 && !data.page.hasNext;

  return (
    <div className="space-y-6">
      {firstTime ? <ConnectInstructions /> : null}
      <MyGrantsCard />
      {can("api-keys:manage") ? <WorkspaceMcpCard /> : null}
      {firstTime ? null : <ConnectInstructions />}
    </div>
  );
}
