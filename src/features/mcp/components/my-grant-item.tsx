import { Building2, Unplug } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatRelative } from "@/lib/format";

import type { OAuthGrant } from "../api/oauth";
import { grantAppName } from "../lib/grants";
import { ClientLogo } from "./client-logo";
import { WorkspaceChips } from "./workspace-chips";

type MyGrantItemProps = {
  grant: OAuthGrant;
  onEditWorkspaces: () => void;
  onDisconnect: () => void;
};

/** One of the user's connections: app, workspaces, last use and actions. */
export function MyGrantItem({ grant, onEditWorkspaces, onDisconnect }: MyGrantItemProps) {
  const name = grantAppName(grant);

  return (
    <li className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <ClientLogo clientId={grant.client?.clientId} logoUri={grant.client?.logoUri} />
        <div className="min-w-0 space-y-1.5">
          <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
            <span className="font-medium">{name}</span>
            <span className="text-xs text-muted-foreground">
              {grant.lastUsedAt ? `Last used ${formatRelative(grant.lastUsedAt)}` : "Never used"}
            </span>
          </p>
          <WorkspaceChips workspaces={grant.workspaces} />
        </div>
      </div>
      <div className="flex gap-2 sm:shrink-0">
        <Button
          variant="outline"
          size="sm"
          aria-label={`Workspaces of ${name}`}
          onClick={onEditWorkspaces}
        >
          <Building2 data-icon="inline-start" aria-hidden />
          Workspaces
        </Button>
        <Button variant="ghost" size="sm" aria-label={`Disconnect ${name}`} onClick={onDisconnect}>
          <Unplug data-icon="inline-start" aria-hidden />
          Disconnect
        </Button>
      </div>
    </li>
  );
}
