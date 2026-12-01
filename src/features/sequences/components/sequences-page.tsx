"use client";

import { Route as SequenceIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Can } from "@/components/can";
import { DataTable, type DataTableColumn } from "@/components/data-table/data-table";
import { ListPagination } from "@/components/data-table/list-pagination";
import { EmptyState } from "@/components/empty-state";
import { InfoTip } from "@/components/info-tip";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { SearchInput } from "@/components/search-input";
import { useListParams } from "@/hooks/use-list-params";
import { toSortParam } from "@/lib/api/pagination";
import { formatRelative, humanizeEnum } from "@/lib/format";
import { isNullish } from "@/lib/nullish";

import { fromApiDefinition } from "../lib/api-definition";
import {
  useSequences,
  SEQUENCE_SORT_FIELDS,
  SEQUENCE_STATUSES,
  type Sequence,
} from "../api/sequences";
import { summarizeTrigger } from "../lib/summaries";
import { NewSequenceDialog } from "./new-sequence-dialog";

const columns: DataTableColumn<Sequence>[] = [
  {
    id: "name",
    header: "Sequence",
    sortField: "key",
    cell: (sequence) => (
      <div>
        <Link
          href={`/sequences/${sequence.id}`}
          className="font-medium hover:underline"
          onClick={(event) => {
            event.stopPropagation();
          }}
        >
          {sequence.name}
        </Link>
        <p className="font-mono text-xs text-muted-foreground">{sequence.key}</p>
      </div>
    ),
  },
  { id: "status", header: "Status", cell: (sequence) => <StatusBadge status={sequence.status} /> },
  {
    id: "trigger",
    header: "Trigger",
    cell: (sequence) => (
      <span className="text-muted-foreground">
        {summarizeTrigger(fromApiDefinition(sequence.definition).trigger)}
      </span>
    ),
    className: "hidden lg:table-cell",
  },
  {
    id: "version",
    header: "Version",
    cell: (sequence) => (
      <span className="text-xs text-muted-foreground">
        {isNullish(sequence.publishedVersion)
          ? "Unpublished"
          : `v${String(sequence.publishedVersion)}`}
        {sequence.hasUnpublishedChanges && !isNullish(sequence.publishedVersion)
          ? " · changes"
          : ""}
      </span>
    ),
    className: "hidden md:table-cell",
  },
  {
    id: "updated",
    header: "Updated",
    cell: (sequence) => (
      <span className="text-muted-foreground">{formatRelative(sequence.updatedAt)}</span>
    ),
    className: "text-right",
  },
];

export function SequencesPage() {
  const router = useRouter();
  const list = useListParams(["status"], { sortable: SEQUENCE_SORT_FIELDS });
  const { page, size, q, sort, filters, setFilter } = list;
  const { data, error, isLoading, mutate } = useSequences({
    page,
    size,
    status: filters.status || undefined,
    q: q || undefined,
    sort: toSortParam(sort),
  });

  return (
    <>
      <PageHeader
        title="Sequences"
        info={<InfoTip term="sequence" label="About sequences" />}
        actions={
          <Can permission="sequences:write">
            <NewSequenceDialog />
          </Can>
        }
      />
      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center">
        <SearchInput
          value={q}
          onSearch={list.setQuery}
          placeholder="Key prefix or sequence ID"
          label="Search sequences"
        />
        <NativeSelect
          aria-label="Status"
          value={filters.status}
          onChange={(event) => {
            setFilter("status", event.target.value);
          }}
        >
          <NativeSelectOption value="">All statuses</NativeSelectOption>
          {SEQUENCE_STATUSES.map((status) => (
            <NativeSelectOption key={status} value={status}>
              {humanizeEnum(status)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>
      <DataTable
        columns={columns}
        data={data?.items}
        getRowId={(sequence) => sequence.id}
        isLoading={isLoading}
        error={error}
        onRetry={() => void mutate()}
        onRowClick={(sequence) => {
          router.push(`/sequences/${sequence.id}`);
        }}
        pagination={
          <ListPagination
            label="Sequences pagination"
            meta={data?.page}
            itemCount={data?.items.length ?? 0}
            {...list.pagination}
          />
        }
        caption="Sequences"
        sort={sort}
        onSortChange={list.setSort}
        empty={
          <EmptyState
            icon={SequenceIcon}
            title={list.isFiltered ? "No matching sequences" : "No sequences yet"}
            description="Automate welcome series, nudges and win-back flows."
            action={
              list.isFiltered ? undefined : (
                <Can permission="sequences:write">
                  <NewSequenceDialog label="Create your first sequence" />
                </Can>
              )
            }
          />
        }
      />
    </>
  );
}
