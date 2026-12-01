"use client";

import { ArrowLeft, Route as SequenceIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { DataTable, type DataTableColumn } from "@/components/data-table/data-table";
import { ListPagination } from "@/components/data-table/list-pagination";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { StatusBadge } from "@/components/status-badge";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { useListParams } from "@/hooks/use-list-params";
import { usePermissions } from "@/lib/auth/use-current-workspace";
import { formatNumber, formatRelative, humanizeEnum } from "@/lib/format";

import {
  RUN_STATUSES,
  useSequence,
  useSequenceRuns,
  useSequenceStats,
  type SequenceRunSummary,
} from "../api/sequences";
import { runStatusLabel, runStatusTone } from "../lib/run-status";
import { RunDetailSheet } from "./run-detail-sheet";
import { StartRunDialog } from "./start-run-dialog";

export function SequenceRunsPage({ id }: { id: string }) {
  const { can } = usePermissions();
  const list = useListParams(["status"]);
  const { cursor, filters, setFilter } = list;
  const { data: sequence } = useSequence(id);
  const { data: stats } = useSequenceStats(id);
  const { data, error, isLoading, mutate } = useSequenceRuns(id, {
    cursor,
    status: filters.status,
  });
  const [selected, setSelected] = useState<string | null>(null);
  const numericStats = Object.entries(stats ?? {}).filter(
    (entry): entry is [string, number] => typeof entry[1] === "number",
  );

  const columns: DataTableColumn<SequenceRunSummary>[] = [
    {
      id: "status",
      header: "Status",
      cell: (run) => (
        <StatusBadge
          status={run.status}
          label={runStatusLabel(run.status)}
          tone={runStatusTone(run.status)}
        />
      ),
    },
    {
      id: "step",
      header: "Current step",
      cell: (run) => <code className="font-mono text-xs">{run.currentStep ?? "—"}</code>,
    },
    {
      id: "contact",
      header: "Contact",
      cell: (run) =>
        run.contactId ? (
          <Link
            href={`/contacts/${run.contactId}`}
            className="text-xs hover:underline"
            onClick={(event) => {
              event.stopPropagation();
            }}
          >
            {run.contactEmail ?? "View contact"}
          </Link>
        ) : (
          <span className="text-xs text-muted-foreground">Erased contact</span>
        ),
      className: "hidden md:table-cell",
    },
    {
      id: "started",
      header: "Started",
      cell: (run) => <span className="text-muted-foreground">{formatRelative(run.startedAt)}</span>,
      className: "text-right",
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow={
          <Link
            href={`/sequences/${id}`}
            className="inline-flex items-center gap-1 hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" aria-hidden /> Builder
          </Link>
        }
        title={sequence ? `${sequence.name}: runs` : "Runs"}
        actions={
          <>
            {sequence?.definition.trigger.type === "MANUAL" && can("sequences:write") ? (
              <StartRunDialog sequenceId={id} disabled={sequence.status !== "ACTIVE"} />
            ) : null}
          </>
        }
      />
      {numericStats.length > 0 ? (
        <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
          {numericStats.slice(0, 8).map(([key, value]) => (
            <StatCard
              key={key}
              label={humanizeEnum(key.replace(/([a-z])([A-Z])/g, "$1_$2").toUpperCase())}
              value={formatNumber(value)}
            />
          ))}
        </div>
      ) : null}
      <div className="mb-3">
        <NativeSelect
          aria-label="Run status"
          value={filters.status}
          onChange={(event) => {
            setFilter("status", event.target.value);
          }}
        >
          <NativeSelectOption value="">All runs</NativeSelectOption>
          {RUN_STATUSES.map((status) => (
            <NativeSelectOption key={status} value={status}>
              {runStatusLabel(status)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>
      <DataTable
        columns={columns}
        data={data?.items}
        getRowId={(run) => run.id}
        isLoading={isLoading}
        error={error}
        onRetry={() => void mutate()}
        onRowClick={(run) => {
          setSelected(run.id);
        }}
        pagination={
          <ListPagination
            label="Runs pagination"
            meta={data?.page}
            itemCount={data?.items.length ?? 0}
            {...list.pagination}
          />
        }
        caption="Sequence runs"
        empty={
          <EmptyState
            icon={SequenceIcon}
            title="No runs yet"
            description="Runs appear once the sequence is published and triggered."
          />
        }
      />
      <RunDetailSheet
        runId={selected}
        sequenceId={id}
        canCancel={can("sequences:write")}
        onClose={() => {
          setSelected(null);
        }}
      />
    </>
  );
}
