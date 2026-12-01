"use client";

import { ScrollText } from "lucide-react";

import { DataTable, type DataTableColumn } from "@/components/data-table/data-table";
import { ListPagination } from "@/components/data-table/list-pagination";
import { EmptyState } from "@/components/empty-state";
import { useListParams } from "@/hooks/use-list-params";
import { formatDateTime } from "@/lib/format";

import { useAuditEvents, type AuditEvent } from "../api/audit-events";
import { describeAction, describeTargetType } from "../lib/audit-actions";
import { AuditActorCell } from "./audit-actor-cell";

const columns: DataTableColumn<AuditEvent>[] = [
  {
    id: "action",
    header: "Action",
    cell: (event) => (
      <span className="font-medium" title={event.action}>
        {describeAction(event.action)}
      </span>
    ),
  },
  { id: "actor", header: "Actor", cell: (event) => <AuditActorCell actor={event.actor} /> },
  {
    id: "target",
    header: "Target",
    cell: (event) =>
      event.targetType ? (
        <span className="text-sm">
          {describeTargetType(event.targetType)}
          {event.targetId ? (
            <span className="ml-1 font-mono text-xs text-muted-foreground" title={event.targetId}>
              …{event.targetId.slice(-8)}
            </span>
          ) : null}
        </span>
      ) : (
        "—"
      ),
    className: "hidden md:table-cell",
  },
  {
    id: "when",
    header: "When",
    cell: (event) => (
      <span className="whitespace-nowrap text-muted-foreground">
        {formatDateTime(event.createdAt)}
      </span>
    ),
  },
];

export function AuditLogPage() {
  const list = useListParams();
  const { data, error, isLoading, mutate } = useAuditEvents({
    cursor: list.cursor,
    size: list.size,
  });

  return (
    <>
      <DataTable
        columns={columns}
        data={data?.items}
        getRowId={(event) => event.id}
        isLoading={isLoading}
        error={error}
        onRetry={() => void mutate()}
        pagination={
          <ListPagination
            label="Audit log pagination"
            meta={data?.page}
            itemCount={data?.items.length ?? 0}
            {...list.pagination}
          />
        }
        caption="Audit log"
        empty={
          <EmptyState
            icon={ScrollText}
            title="No audit events yet"
            description="Changes to keys, members, providers and publishing appear here."
          />
        }
      />
    </>
  );
}
