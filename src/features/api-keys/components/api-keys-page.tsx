"use client";

import { KeyRound } from "lucide-react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/data-table/data-table";
import { ListPagination } from "@/components/data-table/list-pagination";
import { EmptyState } from "@/components/empty-state";
import { InfoTip } from "@/components/info-tip";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useListParams } from "@/hooks/use-list-params";
import { getErrorMessage } from "@/lib/api/errors";
import { useRevalidate } from "@/lib/api/swr";
import { formatDate, formatRelative } from "@/lib/format";

import {
  API_KEYS_PATH,
  apiKeyStatus,
  revokeApiKey,
  useApiKeys,
  type ApiKey,
} from "../api/api-keys";
import { CreateApiKeyDialog } from "./create-api-key-dialog";

export function ApiKeysPage() {
  const list = useListParams();
  const { data, error, isLoading, mutate } = useApiKeys({ page: list.page, size: list.size });
  const revalidate = useRevalidate();

  async function revoke(key: ApiKey) {
    try {
      await revokeApiKey(key.id);
      await revalidate(API_KEYS_PATH);
      toast.success(`Key "${key.name}" revoked`);
    } catch (cause) {
      toast.error(getErrorMessage(cause));
      throw cause;
    }
  }

  const columns: DataTableColumn<ApiKey>[] = [
    {
      id: "name",
      header: "Key",
      cell: (key) => (
        <div>
          <p className="font-medium">{key.name}</p>
          <p className="font-mono text-xs text-muted-foreground">{key.prefix}…</p>
        </div>
      ),
    },
    { id: "status", header: "Status", cell: (key) => <StatusBadge status={apiKeyStatus(key)} /> },
    {
      id: "scopes",
      header: "Scopes",
      cell: (key) => (
        <span className="text-xs text-muted-foreground" title={key.scopes.join(", ")}>
          {key.scopes.length} scope{key.scopes.length === 1 ? "" : "s"}
        </span>
      ),
      className: "hidden md:table-cell",
    },
    {
      id: "used",
      header: "Last used",
      cell: (key) => (
        <span className="text-muted-foreground">
          {key.lastUsedAt ? formatRelative(key.lastUsedAt) : "Never"}
        </span>
      ),
      className: "hidden md:table-cell",
    },
    {
      id: "expires",
      header: "Expires",
      cell: (key) => (
        <span className="text-muted-foreground">
          {key.expiresAt ? formatDate(key.expiresAt) : "Never"}
        </span>
      ),
      className: "hidden lg:table-cell",
    },
    {
      id: "actions",
      header: <span className="sr-only">Actions</span>,
      className: "w-24 text-right",
      cell: (key) =>
        apiKeyStatus(key) === "ACTIVE" ? (
          <ConfirmDialog
            trigger={
              <Button
                variant="ghost"
                size="sm"
                className="text-destructive"
                aria-label={`Revoke ${key.name}`}
              >
                Revoke
              </Button>
            }
            title={`Revoke "${key.name}"?`}
            description="Requests using this key are rejected immediately. This cannot be undone."
            confirmLabel="Revoke key"
            destructive
            onConfirm={() => revoke(key)}
          />
        ) : null,
    },
  ];

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div className="space-y-1.5">
          <CardTitle className="text-base">API keys</CardTitle>
          <CardDescription className="flex items-center gap-1">
            Keys for server-side access to the REST API.
            <InfoTip term="apiKeyPrefix" label="About stored keys" />
          </CardDescription>
        </div>
        <CreateApiKeyDialog />
      </CardHeader>
      <CardContent>
        <DataTable
          columns={columns}
          data={data?.items}
          getRowId={(key) => key.id}
          isLoading={isLoading}
          error={error}
          onRetry={() => void mutate()}
          caption="API keys"
          pagination={
            <ListPagination
              label="API keys pagination"
              meta={data?.page}
              itemCount={data?.items.length ?? 0}
              {...list.pagination}
            />
          }
          empty={
            <EmptyState
              icon={KeyRound}
              title="No API keys"
              description="Create a key to call the API from your backend."
              action={<CreateApiKeyDialog />}
            />
          }
        />
      </CardContent>
    </Card>
  );
}
