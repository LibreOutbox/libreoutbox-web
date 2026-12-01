"use client";

import { Ban, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Can } from "@/components/can";
import { InfoTip } from "@/components/info-tip";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/data-table/data-table";
import { ListPagination } from "@/components/data-table/list-pagination";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { SearchInput } from "@/components/search-input";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { useListParams } from "@/hooks/use-list-params";
import { toSortParam } from "@/lib/api/pagination";
import { getErrorMessage } from "@/lib/api/errors";
import { useRevalidate } from "@/lib/api/swr";
import { usePermissions } from "@/lib/auth/use-current-workspace";
import { formatDateTime } from "@/lib/format";

import {
  deleteSuppression,
  SUPPRESSIONS_PATH,
  useSuppressions,
  type Suppression,
  SUPPRESSION_SORT_FIELDS,
} from "../api/suppressions";
import { AddSuppressionDialog } from "./add-suppression-dialog";

async function remove(suppression: Suppression, revalidate: (path: string) => Promise<unknown>) {
  try {
    await deleteSuppression(suppression.id);
    await revalidate(SUPPRESSIONS_PATH);
    toast.success(`${suppression.email} can receive email again`);
  } catch (error) {
    toast.error(getErrorMessage(error));
    throw error;
  }
}

export function SuppressionsPage() {
  const { can } = usePermissions();
  const revalidate = useRevalidate();
  const list = useListParams([], { sortable: SUPPRESSION_SORT_FIELDS });
  const { page, size, q, sort } = list;
  const { data, error, isLoading, mutate } = useSuppressions({
    page,
    size,
    q: q || undefined,
    sort: toSortParam(sort),
  });
  const columns: DataTableColumn<Suppression>[] = [
    {
      id: "email",
      header: "Email",
      cell: (row) => <span className="font-medium">{row.email}</span>,
    },
    {
      id: "reason",
      header: "Reason",
      cell: (row) => (
        <span className="flex items-center gap-2">
          <StatusBadge
            status={row.reason}
            tone={
              row.reason === "MANUAL"
                ? "neutral"
                : row.reason === "SOFT_BOUNCE"
                  ? "warning"
                  : "danger"
            }
          />
          {row.softBounceCount ? (
            <span className="text-xs text-muted-foreground">
              {row.softBounceCount} soft bounces
            </span>
          ) : null}
        </span>
      ),
    },
    {
      id: "created",
      header: "Since",
      sortField: "suppressedAt",
      cell: (row) => (
        <span className="text-muted-foreground">{formatDateTime(row.suppressedAt)}</span>
      ),
    },
    {
      id: "actions",
      header: <span className="sr-only">Actions</span>,
      className: "w-12 text-right",
      cell: (row) =>
        can("contacts:write") ? (
          <ConfirmDialog
            trigger={
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Remove suppression for ${row.email}`}
              >
                <Trash2 aria-hidden />
              </Button>
            }
            title="Remove this suppression?"
            description={`${row.email} will receive email again. Only do this if you are sure the address is valid and wants your email.`}
            confirmLabel="Remove"
            destructive
            onConfirm={() => remove(row, revalidate)}
          />
        ) : null,
    },
  ];

  return (
    <>
      <PageHeader
        title={
          <span className="flex items-center gap-2">
            Suppressions <InfoTip term="suppression" label="About suppressions" />
          </span>
        }
        info={<InfoTip term="suppression" label="About suppressions" />}
        actions={
          <Can permission="contacts:write">
            <AddSuppressionDialog />
          </Can>
        }
      />
      <div className="mb-3">
        <SearchInput
          value={q}
          onSearch={list.setQuery}
          placeholder="Start of the email address"
          label="Search suppressions"
        />
      </div>
      <DataTable
        columns={columns}
        data={data?.items}
        getRowId={(row) => row.id}
        isLoading={isLoading}
        error={error}
        onRetry={() => void mutate()}
        pagination={
          <ListPagination
            label="Suppressions pagination"
            meta={data?.page}
            itemCount={data?.items.length ?? 0}
            {...list.pagination}
          />
        }
        caption="Suppressed addresses"
        sort={sort}
        onSortChange={list.setSort}
        empty={
          <EmptyState
            icon={Ban}
            title={q ? "No matching addresses" : "No suppressed addresses"}
            description="Bounces and complaints are added automatically."
          />
        }
      />
    </>
  );
}
