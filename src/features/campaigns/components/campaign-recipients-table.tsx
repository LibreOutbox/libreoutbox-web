"use client";

import Link from "next/link";
import { useState } from "react";

import { DataTable, type DataTableColumn } from "@/components/data-table/data-table";
import { ListPagination } from "@/components/data-table/list-pagination";
import { StatusBadge } from "@/components/status-badge";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { useCursorPager } from "@/hooks/use-cursor-pager";
import { formatDateTime, humanizeEnum } from "@/lib/format";

import { useCampaignRecipients, type CampaignRecipient } from "../api/campaigns";

const STATUSES = [
  "PENDING",
  "QUEUED",
  "SKIPPED",
  "CANCELLED",
] as const satisfies readonly CampaignRecipient["status"][];

/** Recipient states; a queued recipient has a message, whose own status the table shows. */
const STATUS_LABELS: Record<(typeof STATUSES)[number], string> = {
  PENDING: "Not sent yet",
  QUEUED: "Message created",
  SKIPPED: "Skipped",
  CANCELLED: "Cancelled",
};

const columns: DataTableColumn<CampaignRecipient>[] = [
  {
    id: "email",
    header: "Recipient",
    cell: (row) =>
      row.contactId ? (
        <Link href={`/contacts/${row.contactId}`} className="hover:underline">
          {row.email}
        </Link>
      ) : (
        (row.email ?? "Erased contact")
      ),
  },
  {
    id: "status",
    header: "Status",
    // Once a message exists, how far it got says more than the recipient's "queued" state.
    cell: (row) => <StatusBadge status={row.messageStatus ?? row.status} />,
  },
  {
    id: "detail",
    header: "Detail",
    cell: (row) =>
      row.messageId ? (
        <Link href={`/messages/${row.messageId}`} className="text-xs hover:underline">
          View message
        </Link>
      ) : (
        <span className="text-xs text-muted-foreground">
          {row.skipReason ? humanizeEnum(row.skipReason) : "—"}
        </span>
      ),
    className: "hidden md:table-cell",
  },
  {
    id: "sent",
    header: "Queued",
    cell: (row) => <span className="text-muted-foreground">{formatDateTime(row.queuedAt)}</span>,
    className: "text-right",
  },
];

export function CampaignRecipientsTable({ campaignId }: { campaignId: string }) {
  const pager = useCursorPager();
  const [status, setStatus] = useState("");
  const { data, error, isLoading, mutate } = useCampaignRecipients(campaignId, {
    cursor: pager.cursor,
    status,
  });

  return (
    <div className="space-y-3">
      <NativeSelect
        aria-label="Recipient status"
        value={status}
        onChange={(event) => {
          setStatus(event.target.value);
          pager.reset();
        }}
      >
        <NativeSelectOption value="">All recipients</NativeSelectOption>
        {STATUSES.map((value) => (
          <NativeSelectOption key={value} value={value}>
            {STATUS_LABELS[value]}
          </NativeSelectOption>
        ))}
      </NativeSelect>
      <DataTable
        columns={columns}
        data={data?.items}
        getRowId={(row) => row.id}
        isLoading={isLoading}
        error={error}
        onRetry={() => void mutate()}
        pagination={
          <ListPagination
            label="Recipients pagination"
            meta={data?.page}
            itemCount={data?.items.length ?? 0}
            {...pager.pagination}
          />
        }
        caption="Campaign recipients"
        empty={
          <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
            No recipients{status ? " with this status" : " yet"}.
          </p>
        }
      />
    </div>
  );
}
