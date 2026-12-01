"use client";

import { Puzzle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Can } from "@/components/can";
import { DataTable, type DataTableColumn } from "@/components/data-table/data-table";
import { ListPagination } from "@/components/data-table/list-pagination";
import { EmptyState } from "@/components/empty-state";
import { InfoTip } from "@/components/info-tip";
import { StatusBadge } from "@/components/status-badge";
import { formatRelative } from "@/lib/format";

import { usePartials } from "../api/partials";
import type { Partial } from "../api/types";
import { isLayout } from "../lib/partials";
import { NewPartialDialog } from "./new-partial-dialog";

const columns: DataTableColumn<Partial>[] = [
  {
    id: "name",
    header: "Name",
    cell: (partial) => (
      <div className="min-w-0">
        <Link
          href={`/templates/partials/${partial.id}`}
          className="text-sm font-medium hover:underline"
          onClick={(event) => {
            event.stopPropagation();
          }}
        >
          {partial.name}
        </Link>
        <p className="truncate font-mono text-xs text-muted-foreground">{partial.key}</p>
        {partial.description ? (
          <p className="line-clamp-1 text-xs text-muted-foreground">{partial.description}</p>
        ) : null}
      </div>
    ),
  },
  {
    id: "type",
    header: "Type",
    cell: (partial) =>
      isLayout(partial) ? (
        <StatusBadge status="LAYOUT" tone="brand" label="Layout" />
      ) : (
        <StatusBadge status="PARTIAL" tone="neutral" label="Partial" />
      ),
  },
  {
    id: "revision",
    header: "Revision",
    cell: (partial) => <span className="font-mono text-xs">r{partial.revision}</span>,
    className: "hidden md:table-cell",
  },
  {
    id: "updated",
    header: "Updated",
    cell: (partial) => (
      <span className="text-muted-foreground">{formatRelative(partial.updatedAt)}</span>
    ),
    className: "text-right",
  },
];

type PartialsListProps = { page: number; size: number; onPageChange: (page: number) => void };

export function PartialsList({ page, size, onPageChange }: PartialsListProps) {
  const router = useRouter();
  const { data, error, isLoading, mutate } = usePartials({ page, size });

  return (
    <div className="space-y-3">
      <p className="flex items-center gap-1 text-sm text-muted-foreground">
        Reusable snippets ({"{{> footer}}"}) and layouts ({"{{#> layout}}…{{/layout}}"}).
        <InfoTip term="partialPinning" label="How partial changes reach templates" />
      </p>
      <DataTable
        columns={columns}
        data={data?.items}
        getRowId={(partial) => partial.id}
        isLoading={isLoading}
        error={error}
        onRetry={() => void mutate()}
        onRowClick={(partial) => {
          router.push(`/templates/partials/${partial.id}`);
        }}
        pagination={
          <ListPagination
            label="Partials pagination"
            meta={data?.page}
            itemCount={data?.items.length ?? 0}
            onPageChange={onPageChange}
          />
        }
        caption="Partials and layouts"
        empty={
          <EmptyState
            icon={Puzzle}
            title="No partials yet"
            description="Create a shared footer with the unsubscribe link or a layout that gives every email the same frame."
            action={
              <Can permission="templates:write">
                <NewPartialDialog label="Create a partial or layout" />
              </Can>
            }
          />
        }
      />
    </div>
  );
}
