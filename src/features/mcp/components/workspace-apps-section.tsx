"use client";

import { ShieldCheck, Unplug } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/data-table/data-table";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { getErrorMessage } from "@/lib/api/errors";
import { useRevalidate } from "@/lib/api/swr";
import { formatRelative } from "@/lib/format";

import {
  OAUTH_PATH,
  removeWorkspaceFromClient,
  useConnectedClients,
  type ConnectedClient,
} from "../api/oauth";
import { describeRemoval } from "../lib/grants";
import { AppNameCell } from "./app-name-cell";

function appName(client: ConnectedClient["client"]): string {
  return client.name || client.clientId;
}

/** Apps with connections to this workspace; removing one affects this workspace only. */
export function WorkspaceAppsSection({ workspaceName }: { workspaceName: string }) {
  const revalidate = useRevalidate();
  const clients = useConnectedClients(true);
  const [removing, setRemoving] = useState<ConnectedClient["client"] | null>(null);

  async function remove(client: ConnectedClient["client"]) {
    try {
      const result = await removeWorkspaceFromClient(client.id);
      await revalidate(OAUTH_PATH);
      toast.success(describeRemoval(result));
    } catch (cause) {
      toast.error(getErrorMessage(cause));
      throw cause;
    }
  }

  const columns: DataTableColumn<ConnectedClient>[] = [
    {
      id: "name",
      header: "App",
      cell: ({ client }) => (
        <AppNameCell
          name={appName(client)}
          clientId={client.clientId}
          logoUri={client.logoUri}
          clientUri={client.clientUri}
        />
      ),
    },
    { id: "grants", header: "People", cell: (row) => row.activeGrants },
    {
      id: "used",
      header: "Last used",
      cell: (row) => (
        <span className="text-muted-foreground">
          {row.lastUsedAt ? formatRelative(row.lastUsedAt) : "Never"}
        </span>
      ),
    },
    {
      id: "actions",
      header: <span className="sr-only">Actions</span>,
      className: "text-right",
      cell: ({ client }) => (
        <Button
          variant="ghost"
          size="sm"
          aria-label={`Remove ${appName(client)} from this workspace`}
          onClick={() => {
            setRemoving(client);
          }}
        >
          <Unplug data-icon="inline-start" aria-hidden />
          Remove
        </Button>
      ),
    },
  ];

  return (
    <section className="space-y-2" aria-labelledby="workspace-apps-heading">
      <h3 id="workspace-apps-heading" className="text-sm font-medium">
        Apps
      </h3>
      <DataTable
        columns={columns}
        data={clients.data}
        getRowId={(row) => row.client.id}
        isLoading={clients.isLoading}
        error={clients.error}
        onRetry={() => void clients.mutate()}
        caption="Apps connected to this workspace"
        empty={
          <EmptyState
            icon={ShieldCheck}
            title="No apps connected"
            description="When members connect an AI app to this workspace, it appears here."
            className="border-0"
          />
        }
      />
      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(open) => {
          if (!open) {
            setRemoving(null);
          }
        }}
        title={`Remove ${removing ? appName(removing) : "this app"} from ${workspaceName}?`}
        description={`Every member's connection to this app loses access to ${workspaceName} immediately. Their other workspaces are not affected.`}
        confirmLabel="Remove from workspace"
        destructive
        onConfirm={() => (removing ? remove(removing) : Promise.resolve())}
      />
    </section>
  );
}
