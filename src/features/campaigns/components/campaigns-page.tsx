"use client";

import { Megaphone, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Can } from "@/components/can";
import { DataTable, type DataTableColumn } from "@/components/data-table/data-table";
import { ListPagination } from "@/components/data-table/list-pagination";
import { EmptyState } from "@/components/empty-state";
import { InfoTip } from "@/components/info-tip";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { SearchInput } from "@/components/search-input";
import { useListParams } from "@/hooks/use-list-params";
import { toSortParam } from "@/lib/api/pagination";
import { formatDateTime, formatRelative, humanizeEnum } from "@/lib/format";

import {
  CAMPAIGN_SORT_FIELDS,
  CAMPAIGN_STATUSES,
  useCampaigns,
  type Campaign,
} from "../api/campaigns";

const columns: DataTableColumn<Campaign>[] = [
  {
    id: "name",
    header: "Campaign",
    sortField: "name",
    cell: (campaign) => (
      <Link
        href={`/campaigns/${campaign.id}`}
        className="font-medium hover:underline"
        onClick={(event) => {
          event.stopPropagation();
        }}
      >
        {campaign.name}
      </Link>
    ),
  },
  { id: "status", header: "Status", cell: (campaign) => <StatusBadge status={campaign.status} /> },
  {
    id: "scheduled",
    header: "Scheduled",
    cell: (campaign) => (
      <span className="text-muted-foreground">
        {campaign.scheduledAt ? formatDateTime(campaign.scheduledAt) : "—"}
      </span>
    ),
    className: "hidden md:table-cell",
  },
  {
    id: "updated",
    header: "Updated",
    cell: (campaign) => (
      <span className="text-muted-foreground">{formatRelative(campaign.updatedAt)}</span>
    ),
    className: "text-right",
  },
];

export function CampaignsPage() {
  const router = useRouter();
  const list = useListParams(["status"], { sortable: CAMPAIGN_SORT_FIELDS });
  const { page, size, q, sort, filters, setFilter } = list;
  const { data, error, isLoading, mutate } = useCampaigns({
    page,
    size,
    status: filters.status || undefined,
    q: q || undefined,
    sort: toSortParam(sort),
  });
  const newButton = (
    <Button asChild>
      <Link href="/campaigns/new">
        <Plus data-icon="inline-start" aria-hidden />
        New campaign
      </Link>
    </Button>
  );

  return (
    <>
      <PageHeader
        title="Campaigns"
        info={<InfoTip term="campaign" label="About campaigns" />}
        actions={<Can permission="campaigns:write">{newButton}</Can>}
      />
      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center">
        <SearchInput
          value={q}
          onSearch={list.setQuery}
          placeholder="Name prefix or campaign ID"
          label="Search campaigns"
        />
        <NativeSelect
          aria-label="Status"
          value={filters.status}
          onChange={(event) => {
            setFilter("status", event.target.value);
          }}
        >
          <NativeSelectOption value="">All statuses</NativeSelectOption>
          {CAMPAIGN_STATUSES.map((status) => (
            <NativeSelectOption key={status} value={status}>
              {humanizeEnum(status)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>
      <DataTable
        columns={columns}
        data={data?.items}
        getRowId={(campaign) => campaign.id}
        isLoading={isLoading}
        error={error}
        onRetry={() => void mutate()}
        onRowClick={(campaign) => {
          router.push(`/campaigns/${campaign.id}`);
        }}
        pagination={
          <ListPagination
            label="Campaigns pagination"
            meta={data?.page}
            itemCount={data?.items.length ?? 0}
            {...list.pagination}
          />
        }
        caption="Campaigns"
        sort={sort}
        onSortChange={list.setSort}
        empty={
          <EmptyState
            icon={Megaphone}
            title={list.isFiltered ? "No matching campaigns" : "No campaigns yet"}
            description="Needs a published marketing template and an audience."
            action={
              list.isFiltered ? undefined : <Can permission="campaigns:write">{newButton}</Can>
            }
          />
        }
      />
    </>
  );
}
