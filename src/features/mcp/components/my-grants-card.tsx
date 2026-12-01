"use client";

import { Unplug } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { ListPagination } from "@/components/data-table/list-pagination";
import { EmptyState } from "@/components/empty-state";
import { ErrorState } from "@/components/error-state";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getErrorMessage } from "@/lib/api/errors";
import { useRevalidate } from "@/lib/api/swr";

import { OAUTH_PATH, revokeMyGrant, useMyGrants, type OAuthGrant } from "../api/oauth";
import { grantAppName } from "../lib/grants";
import { EditGrantWorkspacesDialog } from "./edit-grant-workspaces-dialog";
import { MyGrantItem } from "./my-grant-item";

/** The signed-in user's MCP connections; each one may use several of their workspaces. */
export function MyGrantsCard() {
  const [page, setPage] = useState(0);
  const { data, error, isLoading, mutate } = useMyGrants(page);
  const revalidate = useRevalidate();
  const [editing, setEditing] = useState<OAuthGrant | null>(null);
  const [revoking, setRevoking] = useState<OAuthGrant | null>(null);

  async function refresh() {
    await Promise.all([mutate(), revalidate(OAUTH_PATH)]);
  }

  async function revoke(grant: OAuthGrant) {
    try {
      await revokeMyGrant(grant.id);
      await refresh();
      toast.success(`${grantAppName(grant)} was disconnected`);
    } catch (cause) {
      toast.error(getErrorMessage(cause));
      throw cause;
    }
  }

  function body() {
    if (error && !data) {
      return <ErrorState error={error} onRetry={() => void mutate()} />;
    }

    if (isLoading || !data) {
      return (
        <div className="space-y-3" aria-busy="true" aria-label="Loading connections">
          <Skeleton className="h-14" />
          <Skeleton className="h-14" />
        </div>
      );
    }

    if (data.items.length === 0) {
      return (
        <EmptyState
          icon={Unplug}
          title="No connected apps"
          description="Follow the steps below to connect Claude, ChatGPT or another assistant."
          className="border-0"
        />
      );
    }

    return (
      <>
        <ul className="divide-y" aria-label="Your MCP connections">
          {data.items.map((grant) => (
            <MyGrantItem
              key={grant.id}
              grant={grant}
              onEditWorkspaces={() => {
                setEditing(grant);
              }}
              onDisconnect={() => {
                setRevoking(grant);
              }}
            />
          ))}
        </ul>
        <ListPagination meta={data.page} itemCount={data.items.length} onPageChange={setPage} />
      </>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Your connections</CardTitle>
        <CardDescription>
          AI apps you connected, and the workspaces each one may use.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {body()}
        {editing ? (
          <EditGrantWorkspacesDialog
            key={editing.id}
            grant={editing}
            open
            onOpenChange={(open) => {
              if (!open) {
                setEditing(null);
              }
            }}
            onSaved={refresh}
          />
        ) : null}
        <ConfirmDialog
          open={revoking !== null}
          onOpenChange={(open) => {
            if (!open) {
              setRevoking(null);
            }
          }}
          title={`Disconnect ${revoking ? grantAppName(revoking) : "this app"}?`}
          description="It loses access to all your workspaces immediately. You can connect it again later."
          confirmLabel="Disconnect"
          destructive
          onConfirm={() => (revoking ? revoke(revoking) : Promise.resolve())}
        />
      </CardContent>
    </Card>
  );
}
