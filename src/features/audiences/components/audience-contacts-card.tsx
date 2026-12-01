"use client";

import Link from "next/link";

import { DataTable, type DataTableColumn } from "@/components/data-table/data-table";
import { ListPagination } from "@/components/data-table/list-pagination";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useCursorPager } from "@/hooks/use-cursor-pager";

import { useAudienceContacts, type AudienceContact } from "../api/audiences";

const columns: DataTableColumn<AudienceContact>[] = [
  {
    id: "email",
    header: "Email",
    cell: (contact) => (
      <Link href={`/contacts/${contact.id}`} className="hover:underline">
        {contact.email}
      </Link>
    ),
  },
  {
    id: "externalId",
    header: "External ID",
    cell: (contact) => <span className="font-mono text-xs">{contact.externalId ?? "—"}</span>,
  },
];

/** Contacts currently in the saved audience. */
export function AudienceContactsCard({ audienceId }: { audienceId: string }) {
  const pager = useCursorPager();
  const { data, error, isLoading, mutate } = useAudienceContacts(audienceId, pager.cursor);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">Eligible contacts (saved definition)</CardTitle>
      </CardHeader>
      <CardContent>
        <DataTable
          columns={columns}
          data={data?.items}
          getRowId={(contact) => contact.id}
          isLoading={isLoading}
          error={error}
          onRetry={() => void mutate()}
          pagination={
            <ListPagination
              label="Eligible contacts pagination"
              meta={data?.page}
              itemCount={data?.items.length ?? 0}
              {...pager.pagination}
            />
          }
          caption="Eligible contacts"
          empty={
            <p className="text-sm text-muted-foreground">
              {data?.page.nextCursor
                ? "No matches in this part of your contacts. Go to the next page to keep searching."
                : "No contacts match the saved definition."}
            </p>
          }
        />
      </CardContent>
    </Card>
  );
}
