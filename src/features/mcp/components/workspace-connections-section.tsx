"use client";

import { Unplug } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/data-table/data-table";
import { ListPagination } from "@/components/data-table/list-pagination";
import { Button } from "@/components/ui/button";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { getErrorMessage } from "@/lib/api/errors";
import { useRevalidate } from "@/lib/api/swr";
import { formatRelative } from "@/lib/format";

import {
  OAUTH_PATH,
  removeWorkspaceFromAllGrants,
  removeWorkspaceFromGrant,
  useConnectedClients,
  useWorkspaceGrants,
  type OAuthGrant,
} from "../api/oauth";
import { describeRemoval, grantAppName, grantUserName } from "../lib/grants";
import { AppNameCell } from "./app-name-cell";
import { ScopeList } from "./scope-list";

type Pending = { kind: "one"; grant: OAuthGrant } | { kind: "all" } | null;

/** Each member's connection with access to this workspace; removal affects this workspace only. */
export function WorkspaceConnectionsSection({ workspaceName }: { workspaceName: string }) {
  const revalidate = useRevalidate();
  const [page, setPage] = useState(0);
  const [clientId, setClientId] = useState("");
  const clients = useConnectedClients(true);
  const grants = useWorkspaceGrants(true, { page, clientId: clientId || undefined });
  const [pending, setPending] = useState<Pending>(null);
  const hasConnections = (grants.data?.items.length ?? 0) > 0;

  async function run(action: () => Promise<{ connections: number; revoked: number }>) {
    try {
      const result = await action();
      await revalidate(OAUTH_PATH);
      toast.success(describeRemoval(result));
    } catch (cause) {
      toast.error(getErrorMessage(cause));
      throw cause;
    }
  }

  const columns: DataTableColumn<OAuthGrant>[] = [
    {
      id: "app",
      header: "App",
      cell: (grant) => (
        <AppNameCell
          name={grantAppName(grant)}
          clientId={grant.client?.clientId}
          logoUri={grant.client?.logoUri}
          clientUri={grant.client?.clientUri}
        />
      ),
    },
    { id: "user", header: "Connected by", cell: (grant) => grantUserName(grant) },
    {
      id: "scopes",
      header: "Permissions",
      className: "hidden lg:table-cell",
      mobile: "hidden",
      cell: (grant) => <ScopeList scopes={grant.scopes} />,
    },
    {
      id: "used",
      header: "Last used",
      cell: (grant) => (
        <span className="text-muted-foreground">
          {grant.lastUsedAt ? formatRelative(grant.lastUsedAt) : "Never"}
        </span>
      ),
    },
    {
      id: "actions",
      header: <span className="sr-only">Actions</span>,
      className: "text-right",
      cell: (grant) => (
        <Button
          variant="ghost"
          size="sm"
          aria-label={`Remove access of ${grantAppName(grant)} for ${grantUserName(grant)}`}
          onClick={() => {
            setPending({ kind: "one", grant });
          }}
        >
          <Unplug data-icon="inline-start" aria-hidden />
          Remove
        </Button>
      ),
    },
  ];

  return (
    <section className="space-y-2" aria-labelledby="workspace-connections-heading">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="workspace-connections-heading" className="text-sm font-medium">
          Connections
        </h3>
        <div className="flex flex-wrap items-center gap-2">
          <NativeSelect
            aria-label="Filter by app"
            size="sm"
            value={clientId}
            onChange={(event) => {
              setClientId(event.target.value);
              setPage(0);
            }}
          >
            <NativeSelectOption value="">All apps</NativeSelectOption>
            {(clients.data ?? []).map(({ client }) => (
              <NativeSelectOption key={client.id} value={client.id}>
                {client.name || client.clientId}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          <Button
            variant="outline"
            size="sm"
            disabled={!hasConnections}
            onClick={() => {
              setPending({ kind: "all" });
            }}
          >
            Remove all
          </Button>
        </div>
      </div>
      <DataTable
        columns={columns}
        data={grants.data?.items}
        getRowId={(grant) => grant.id}
        isLoading={grants.isLoading}
        error={grants.error}
        onRetry={() => void grants.mutate()}
        caption="Connections with access to this workspace"
        empty={<p className="p-4 text-sm text-muted-foreground">No connections.</p>}
      />
      <ListPagination
        meta={grants.data?.page}
        itemCount={grants.data?.items.length ?? 0}
        onPageChange={setPage}
      />
      <ConfirmDialog
        open={pending !== null}
        onOpenChange={(open) => {
          if (!open) {
            setPending(null);
          }
        }}
        title={
          pending?.kind === "all"
            ? `Remove every connection's access to ${workspaceName}?`
            : `Remove ${workspaceName} from this connection?`
        }
        description={
          pending?.kind === "all"
            ? `No AI app can use ${workspaceName} until members connect it again. Members' other workspaces are not affected.`
            : `${pending?.kind === "one" ? grantAppName(pending.grant) : "The app"} loses access to ${workspaceName} immediately. ${pending?.kind === "one" ? grantUserName(pending.grant) : "The member"}'s other workspaces are not affected.`
        }
        confirmLabel={pending?.kind === "all" ? "Remove all" : "Remove from workspace"}
        destructive
        onConfirm={() => {
          if (pending?.kind === "all") {
            return run(removeWorkspaceFromAllGrants);
          }

          return pending
            ? run(() => removeWorkspaceFromGrant(pending.grant.id))
            : Promise.resolve();
        }}
      />
    </section>
  );
}
