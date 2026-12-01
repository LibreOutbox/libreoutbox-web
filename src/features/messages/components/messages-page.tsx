"use client";

import { Inbox } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Can } from "@/components/can";
import { DataTable, type DataTableColumn } from "@/components/data-table/data-table";
import { ListPagination } from "@/components/data-table/list-pagination";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { useListParams } from "@/hooks/use-list-params";
import { formatDateTime, formatRelative, humanizeEnum } from "@/lib/format";

import { recipientOf, useMessages, type Message } from "../api/messages";
import { toCreationRange } from "../lib/date-range";
import { MESSAGE_FILTER_NAMES, MessagesFilters } from "./messages-filters";
import { SendMessageDialog } from "./send-message-dialog";

const columns: DataTableColumn<Message>[] = [
  {
    id: "to",
    header: "Recipient",
    cell: (message) => (
      <Link
        href={`/messages/${message.id}`}
        className="font-medium break-all hover:underline"
        onClick={(event) => {
          event.stopPropagation();
        }}
      >
        {recipientOf(message)}
      </Link>
    ),
  },
  {
    id: "status",
    header: "Status",
    cell: (message) => (
      <span className="flex flex-col items-start gap-1">
        <StatusBadge status={message.status} />
        {message.errorCode ? (
          <span className="font-mono text-[11px] text-muted-foreground">{message.errorCode}</span>
        ) : null}
      </span>
    ),
  },
  {
    id: "subject",
    header: "Subject",
    cell: (message) => (
      <span className="line-clamp-1 text-muted-foreground">{message.subject ?? "—"}</span>
    ),
    className: "hidden md:table-cell",
  },
  {
    id: "template",
    header: "Template",
    cell: (message) => <span className="font-mono text-xs">{message.template}</span>,
    className: "hidden lg:table-cell",
  },
  {
    id: "origin",
    header: "Origin",
    cell: (message) => humanizeEnum(message.origin),
    className: "hidden xl:table-cell",
  },
  {
    id: "sent",
    header: "Sent",
    cell: (message) => (
      <span
        className="whitespace-nowrap text-muted-foreground"
        title={formatDateTime(message.sentAt ?? message.createdAt)}
      >
        {message.sentAt
          ? formatRelative(message.sentAt)
          : `Created ${formatRelative(message.createdAt)}`}
      </span>
    ),
    className: "text-right",
  },
];

/** The log of sent emails: search by identifier, filter and open a message for its preview. */
export function MessagesPage() {
  const router = useRouter();
  const list = useListParams(MESSAGE_FILTER_NAMES);
  const { cursor, size, q, filters } = list;
  const { data, error, isLoading, mutate } = useMessages({
    cursor,
    size,
    q,
    status: filters.status,
    origin: filters.origin,
    templateKey: filters.templateKey,
    campaignId: filters.campaignId,
    contactId: filters.contactId,
    ...toCreationRange(filters.from, filters.to),
  });

  return (
    <>
      <PageHeader
        title="Messages"
        description="Every email sent from the API, sequences and campaigns, newest first."
        actions={
          <Can permission="messages:send">
            <SendMessageDialog />
          </Can>
        }
      />
      <MessagesFilters
        q={q}
        filters={filters}
        onQueryChange={list.setQuery}
        onFilterChange={list.setFilter}
      />
      <DataTable
        columns={columns}
        data={data?.items}
        getRowId={(message) => message.id}
        isLoading={isLoading}
        error={error}
        onRetry={() => void mutate()}
        onRowClick={(message) => {
          router.push(`/messages/${message.id}`);
        }}
        caption="Messages"
        pagination={
          <ListPagination
            label="Messages pagination"
            meta={data?.page}
            itemCount={data?.items.length ?? 0}
            {...list.pagination}
          />
        }
        empty={
          list.isFiltered ? (
            <EmptyState
              icon={Inbox}
              title="No matching messages"
              description="Search matches exact identifiers and full email addresses. Try clearing a filter."
            />
          ) : (
            <EmptyState
              icon={Inbox}
              title="No messages yet"
              description="Emails from the API, sequences and campaigns appear here."
              action={
                <Can permission="messages:send">
                  <SendMessageDialog label="Send your first email" />
                </Can>
              }
            />
          )
        }
      />
    </>
  );
}
