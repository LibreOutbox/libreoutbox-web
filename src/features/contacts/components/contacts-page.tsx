"use client";

import { Plus, Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Can } from "@/components/can";
import { DataTable, type DataTableColumn } from "@/components/data-table/data-table";
import { ListPagination } from "@/components/data-table/list-pagination";
import { EmptyState } from "@/components/empty-state";
import { InfoTip } from "@/components/info-tip";
import { PageHeader } from "@/components/page-header";
import { SearchInput } from "@/components/search-input";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { useListParams } from "@/hooks/use-list-params";
import { toSortParam } from "@/lib/api/pagination";
import { formatRelative } from "@/lib/format";

import { CONTACT_SORT_FIELDS, useContacts } from "../api/contacts";
import type { Contact } from "../api/types";
import { ContactFormDialog } from "./contact-form-dialog";

const columns: DataTableColumn<Contact>[] = [
  {
    id: "email",
    header: "Email",
    sortField: "email",
    cell: (contact) => (
      <Link
        href={`/contacts/${contact.id}`}
        className="font-medium hover:underline"
        onClick={(event) => {
          event.stopPropagation();
        }}
      >
        {contact.email}
      </Link>
    ),
  },
  { id: "status", header: "Status", cell: (contact) => <StatusBadge status={contact.status} /> },
  {
    id: "subscribed",
    header: "Marketing",
    cell: (contact) => <StatusBadge status={contact.subscribed ? "SUBSCRIBED" : "UNSUBSCRIBED"} />,
    className: "hidden md:table-cell",
  },
  {
    id: "externalId",
    header: "External ID",
    cell: (contact) => <span className="font-mono text-xs">{contact.externalId ?? "—"}</span>,
    className: "hidden lg:table-cell",
  },
  {
    id: "created",
    header: "Added",
    sortField: "createdAt",
    cell: (contact) => (
      <span className="text-muted-foreground">{formatRelative(contact.createdAt)}</span>
    ),
    className: "text-right",
  },
];

export function ContactsPage() {
  const router = useRouter();
  const list = useListParams(["subscribed"], { sortable: CONTACT_SORT_FIELDS });
  const { page, size, q, sort, filters, setQuery, setFilter } = list;
  const { data, error, isLoading, mutate } = useContacts({
    page,
    size,
    q: q || undefined,
    sort: toSortParam(sort),
    subscribed: filters.subscribed ? filters.subscribed === "true" : undefined,
  });
  const filtered = list.isFiltered;
  const newButton = (
    <ContactFormDialog
      trigger={
        <Button>
          <Plus data-icon="inline-start" aria-hidden />
          New contact
        </Button>
      }
      onSaved={(contact) => {
        router.push(`/contacts/${contact.id}`);
      }}
    />
  );

  return (
    <>
      <PageHeader
        title="Contacts"
        info={<InfoTip term="contact" label="About contacts" />}
        actions={<Can permission="contacts:write">{newButton}</Can>}
      />
      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center">
        <SearchInput
          value={q}
          onSearch={setQuery}
          placeholder="Email prefix, external ID or contact ID"
          label="Search contacts"
        />
        <NativeSelect
          aria-label="Marketing subscription"
          value={filters.subscribed}
          onChange={(event) => {
            setFilter("subscribed", event.target.value);
          }}
        >
          <NativeSelectOption value="">All contacts</NativeSelectOption>
          <NativeSelectOption value="true">Subscribed</NativeSelectOption>
          <NativeSelectOption value="false">Not subscribed</NativeSelectOption>
        </NativeSelect>
      </div>
      <DataTable
        columns={columns}
        data={data?.items}
        getRowId={(contact) => contact.id}
        isLoading={isLoading}
        error={error}
        onRetry={() => void mutate()}
        onRowClick={(contact) => {
          router.push(`/contacts/${contact.id}`);
        }}
        caption="Contacts"
        sort={sort}
        onSortChange={list.setSort}
        pagination={
          <ListPagination
            label="Contacts pagination"
            meta={data?.page}
            itemCount={data?.items.length ?? 0}
            {...list.pagination}
          />
        }
        empty={
          filtered ? (
            <EmptyState
              icon={Users}
              title="No matching contacts"
              description="Try a different search or filter."
            />
          ) : (
            <EmptyState
              icon={Users}
              title="No contacts yet"
              description="Contacts appear when you send email or track events, or add one by hand."
              action={<Can permission="contacts:write">{newButton}</Can>}
            />
          )
        }
      />
    </>
  );
}
