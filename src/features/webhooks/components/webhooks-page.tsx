"use client";

import { Pencil, Plus, Trash2, Webhook } from "lucide-react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/data-table/data-table";
import { ListPagination } from "@/components/data-table/list-pagination";
import { EmptyState } from "@/components/empty-state";
import { InfoTip } from "@/components/info-tip";
import { SearchInput } from "@/components/search-input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useListParams } from "@/hooks/use-list-params";
import { getErrorMessage } from "@/lib/api/errors";
import { toSortParam } from "@/lib/api/pagination";
import { useRevalidate } from "@/lib/api/swr";

import {
  deleteWebhookEndpoint,
  useWebhookEndpoints,
  WEBHOOK_SORT_FIELDS,
  WEBHOOKS_PATH,
  type WebhookEndpoint,
} from "../api/webhooks";
import { WebhookFormDialog } from "./webhook-form-dialog";

export function WebhooksPage() {
  const list = useListParams([], { sortable: WEBHOOK_SORT_FIELDS });
  const { data, error, isLoading, mutate } = useWebhookEndpoints(true, {
    page: list.page,
    size: list.size,
    q: list.q || undefined,
    sort: toSortParam(list.sort),
  });
  const revalidate = useRevalidate();

  async function remove(endpoint: WebhookEndpoint) {
    try {
      await deleteWebhookEndpoint(endpoint.id);
      await revalidate(WEBHOOKS_PATH);
      toast.success("Webhook endpoint deleted");
    } catch (cause) {
      toast.error(getErrorMessage(cause));
      throw cause;
    }
  }

  const newButton = (
    <WebhookFormDialog
      trigger={
        <Button>
          <Plus data-icon="inline-start" aria-hidden />
          New endpoint
        </Button>
      }
    />
  );

  const columns: DataTableColumn<WebhookEndpoint>[] = [
    {
      id: "name",
      header: "Endpoint",
      sortField: "key",
      cell: (endpoint) => (
        <div>
          <p className="font-medium">{endpoint.name}</p>
          <p className="font-mono text-xs text-muted-foreground">{endpoint.key}</p>
        </div>
      ),
    },
    {
      id: "url",
      header: "URL",
      cell: (endpoint) => <span className="font-mono text-xs break-all">{endpoint.url}</span>,
    },
    {
      id: "actions",
      header: <span className="sr-only">Actions</span>,
      className: "w-24 text-right",
      cell: (endpoint) => (
        <div className="flex justify-end">
          <WebhookFormDialog
            endpoint={endpoint}
            trigger={
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Edit ${endpoint.name}`}
                title="Edit"
              >
                <Pencil aria-hidden />
              </Button>
            }
          />
          <ConfirmDialog
            trigger={
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Delete ${endpoint.name}`}
                title="Delete"
              >
                <Trash2 aria-hidden />
              </Button>
            }
            title={`Delete “${endpoint.name}”?`}
            description="Sequence steps that call this endpoint will fail and take their failed branch."
            confirmLabel="Delete endpoint"
            destructive
            onConfirm={() => remove(endpoint)}
          />
        </div>
      ),
    },
  ];

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div className="space-y-1.5">
          <CardTitle className="text-base">Webhook endpoints</CardTitle>
          <CardDescription className="flex items-center gap-1">
            Endpoints that sequence steps call.
            <InfoTip term="webhookSigning" label="About webhook signatures" />
          </CardDescription>
        </div>
        {newButton}
      </CardHeader>
      <CardContent>
        <div className="mb-3">
          <SearchInput
            value={list.q}
            onSearch={list.setQuery}
            placeholder="Key prefix or endpoint ID"
            label="Search webhook endpoints"
          />
        </div>
        <DataTable
          columns={columns}
          data={data?.items}
          getRowId={(endpoint) => endpoint.id}
          isLoading={isLoading}
          error={error}
          onRetry={() => void mutate()}
          caption="Webhook endpoints"
          sort={list.sort}
          onSortChange={list.setSort}
          pagination={
            <ListPagination
              label="Webhook endpoints pagination"
              meta={data?.page}
              itemCount={data?.items.length ?? 0}
              {...list.pagination}
            />
          }
          empty={
            list.q ? (
              <EmptyState icon={Webhook} title="No matching endpoints" />
            ) : (
              <EmptyState
                icon={Webhook}
                title="No webhook endpoints"
                description="Let sequences notify your CRM, Slack or backend."
                action={newButton}
              />
            )
          }
        />
      </CardContent>
    </Card>
  );
}
