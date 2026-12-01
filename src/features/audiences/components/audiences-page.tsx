"use client";

import { Plus, UsersRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Can } from "@/components/can";
import { InfoTip } from "@/components/info-tip";
import { DataTable, type DataTableColumn } from "@/components/data-table/data-table";
import { ListPagination } from "@/components/data-table/list-pagination";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { SearchInput } from "@/components/search-input";
import { useListParams } from "@/hooks/use-list-params";
import { toSortParam } from "@/lib/api/pagination";
import { formatRelative } from "@/lib/format";
import { asPredicate } from "@/lib/predicates/parse";
import { countConditions, predicateToTree } from "@/lib/predicates/tree";

import { AUDIENCE_SORT_FIELDS, useAudiences, type Audience } from "../api/audiences";

function describeDefinition(audience: Audience) {
  try {
    const count = countConditions(predicateToTree(asPredicate(audience.definition)));

    return count === 0 ? "Everyone" : `${count} condition${count === 1 ? "" : "s"}`;
  } catch {
    return "Custom (JSON)";
  }
}

const columns: DataTableColumn<Audience>[] = [
  {
    id: "name",
    header: "Audience",
    sortField: "key",
    cell: (audience) => (
      <div>
        <Link
          href={`/audiences/${audience.id}`}
          className="font-medium hover:underline"
          onClick={(event) => {
            event.stopPropagation();
          }}
        >
          {audience.name}
        </Link>
        <p className="font-mono text-xs text-muted-foreground">
          {audience.key}
          {audience.archivedAt ? " · Archived" : ""}
        </p>
      </div>
    ),
  },
  {
    id: "definition",
    header: "Definition",
    cell: describeDefinition,
    className: "hidden md:table-cell",
  },
  {
    id: "description",
    header: "Description",
    cell: (audience) => (
      <span className="line-clamp-1 text-muted-foreground">{audience.description ?? "—"}</span>
    ),
    className: "hidden lg:table-cell",
  },
  {
    id: "updated",
    header: "Updated",
    cell: (audience) => (
      <span className="text-muted-foreground">{formatRelative(audience.updatedAt)}</span>
    ),
    className: "text-right",
  },
];

export function AudiencesPage() {
  const router = useRouter();
  const list = useListParams(["archived"], { sortable: AUDIENCE_SORT_FIELDS });
  const { page, size, q, sort, filters, setFilter } = list;
  const includeArchived = filters.archived === "true";
  const { data, error, isLoading, mutate } = useAudiences({
    page,
    size,
    includeArchived,
    q: q || undefined,
    sort: toSortParam(sort),
  });
  const newButton = (
    <Button asChild>
      <Link href="/audiences/new">
        <Plus data-icon="inline-start" aria-hidden />
        New audience
      </Link>
    </Button>
  );

  return (
    <>
      <PageHeader
        title={
          <span className="flex items-center gap-2">
            Audiences <InfoTip term="audience" label="About audiences" />
          </span>
        }
        info={<InfoTip term="audience" label="About audiences" />}
        actions={<Can permission="audiences:write">{newButton}</Can>}
      />
      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
        <SearchInput
          value={q}
          onSearch={list.setQuery}
          placeholder="Key prefix or audience ID"
          label="Search audiences"
        />
        <label className="flex min-h-10 items-center gap-2 text-sm text-muted-foreground">
          <Switch
            checked={includeArchived}
            onCheckedChange={(checked) => {
              setFilter("archived", checked ? "true" : "");
            }}
          />
          Show archived audiences
        </label>
      </div>
      <DataTable
        columns={columns}
        data={data?.items}
        getRowId={(audience) => audience.id}
        isLoading={isLoading}
        error={error}
        onRetry={() => void mutate()}
        onRowClick={(audience) => {
          router.push(`/audiences/${audience.id}`);
        }}
        pagination={
          <ListPagination
            label="Audiences pagination"
            meta={data?.page}
            itemCount={data?.items.length ?? 0}
            {...list.pagination}
          />
        }
        caption="Audiences"
        sort={sort}
        onSortChange={list.setSort}
        empty={
          q ? (
            <EmptyState
              icon={UsersRound}
              title="No matching audiences"
              description="Search matches the start of the key or the exact ID."
            />
          ) : (
            <EmptyState
              icon={UsersRound}
              title="No audiences yet"
              description="Save a segment of contacts to target with campaigns."
              action={<Can permission="audiences:write">{newButton}</Can>}
            />
          )
        }
      />
    </>
  );
}
