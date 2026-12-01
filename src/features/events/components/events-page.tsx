"use client";

import { Activity, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Can } from "@/components/can";
import { DataTable, type DataTableColumn } from "@/components/data-table/data-table";
import { ListPagination } from "@/components/data-table/list-pagination";
import { EmptyState } from "@/components/empty-state";
import { InfoTip } from "@/components/info-tip";
import { PageHeader } from "@/components/page-header";
import { SearchInput } from "@/components/search-input";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useListParams } from "@/hooks/use-list-params";
import { formatDateTime, formatRelative } from "@/lib/format";

import { useEvents, type TrackedEvent } from "../api/events";
import { TrackEventDialog } from "./track-event-dialog";

const columns: DataTableColumn<TrackedEvent>[] = [
  {
    id: "name",
    header: "Event",
    cell: (event) => <span className="font-mono text-sm font-medium">{event.name}</span>,
  },
  {
    id: "contact",
    header: "Contact",
    cell: (event) =>
      event.contactId ? (
        <Link
          href={`/contacts/${event.contactId}`}
          className="hover:underline"
          onClick={(clickEvent) => {
            clickEvent.stopPropagation();
          }}
        >
          {event.contactEmail ?? "View contact"}
        </Link>
      ) : (
        "—"
      ),
  },
  {
    id: "correlation",
    header: "Correlation key",
    cell: (event) => <span className="font-mono text-xs">{event.correlationKey ?? "—"}</span>,
    className: "hidden md:table-cell",
  },
  {
    id: "time",
    header: "Occurred",
    cell: (event) => (
      <span className="text-muted-foreground">{formatRelative(event.occurredAt)}</span>
    ),
    className: "text-right",
  },
];

export function EventsPage() {
  const list = useListParams(["contactId", "name"]);
  const { cursor, size, q, filters, setFilter } = list;
  const { data, error, isLoading, mutate } = useEvents({
    cursor,
    size,
    q: q || undefined,
    name: filters.name || undefined,
    contactId: filters.contactId || undefined,
  });
  const [selected, setSelected] = useState<TrackedEvent | null>(null);

  return (
    <>
      <PageHeader
        title="Events"
        info={<InfoTip term="event" label="About events" />}
        actions={
          <Can permission="events:write">
            <TrackEventDialog />
          </Can>
        }
      />
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <SearchInput
          value={q}
          onSearch={list.setQuery}
          placeholder="Event ID or correlation key"
          label="Search events"
        />
        <SearchInput
          value={filters.name}
          onSearch={(value) => {
            setFilter("name", value.trim());
          }}
          placeholder="Exact event name, e.g. order.completed"
          label="Filter by event name"
        />
        {filters.contactId ? (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setFilter("contactId", "");
            }}
          >
            Contact {filters.contactId.slice(0, 8)}…
            <X data-icon="inline-end" aria-label="Clear contact filter" />
          </Button>
        ) : null}
      </div>
      <DataTable
        columns={columns}
        data={data?.items}
        getRowId={(event) => event.id}
        isLoading={isLoading}
        error={error}
        onRetry={() => void mutate()}
        onRowClick={setSelected}
        pagination={
          <ListPagination
            label="Events pagination"
            meta={data?.page}
            itemCount={data?.items.length ?? 0}
            {...list.pagination}
          />
        }
        caption="Events"
        empty={
          <EmptyState
            icon={Activity}
            title={list.isFiltered ? "No matching events" : "No events yet"}
            description="Track events from your backend with POST /api/v1/events."
            action={
              <Can permission="events:write">
                <TrackEventDialog />
              </Can>
            }
          />
        }
      />
      <Sheet
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open) {
            setSelected(null);
          }
        }}
      >
        <SheetContent>
          {selected ? (
            <>
              <SheetHeader>
                <SheetTitle className="font-mono">{selected.name}</SheetTitle>
                <SheetDescription>{formatDateTime(selected.occurredAt)}</SheetDescription>
              </SheetHeader>
              <div className="space-y-3 px-4 text-sm">
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
                  <dt className="text-muted-foreground">Event ID</dt>
                  <dd className="font-mono text-xs break-all">{selected.eventId}</dd>
                  <dt className="text-muted-foreground">Correlation</dt>
                  <dd className="font-mono text-xs break-all">{selected.correlationKey ?? "—"}</dd>
                </dl>
                <pre className="overflow-auto rounded-md bg-muted p-3 text-xs">
                  {JSON.stringify(selected.data, null, 2)}
                </pre>
              </div>
            </>
          ) : null}
        </SheetContent>
      </Sheet>
    </>
  );
}
