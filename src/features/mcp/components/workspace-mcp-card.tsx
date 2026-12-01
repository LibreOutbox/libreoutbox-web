"use client";

import { InfoTip } from "@/components/info-tip";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useCurrentWorkspace } from "@/lib/auth/use-current-workspace";

import { WorkspaceAppsSection } from "./workspace-apps-section";
import { WorkspaceConnectionsSection } from "./workspace-connections-section";

/** AI apps with access to the current workspace, for administrators (`api-keys:manage`). */
export function WorkspaceMcpCard() {
  const workspace = useCurrentWorkspace();
  const workspaceName = workspace?.name ?? "this workspace";

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-1 text-base">
          Connected apps in {workspaceName}
          <InfoTip term="mcpClients" label="About connected apps" />
        </CardTitle>
        <CardDescription>
          Removing access here affects only {workspaceName}; members&apos; other workspaces keep
          their connections.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <WorkspaceAppsSection workspaceName={workspaceName} />
        <WorkspaceConnectionsSection workspaceName={workspaceName} />
      </CardContent>
    </Card>
  );
}
