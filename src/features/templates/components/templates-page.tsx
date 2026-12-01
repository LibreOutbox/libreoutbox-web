"use client";

import { FileCode2 } from "lucide-react";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SearchInput } from "@/components/search-input";
import { useListParams } from "@/hooks/use-list-params";
import { toSortParam } from "@/lib/api/pagination";
import { formatRelative } from "@/lib/format";

import { TEMPLATE_SORT_FIELDS, useTemplates } from "../api/templates";
import type { Template } from "../api/types";
import { NewPartialDialog } from "./new-partial-dialog";
import { NewTemplateDialog } from "./new-template-dialog";
import { PartialsList } from "./partials-list";
import { TemplateStatusBadge } from "./template-status-badge";

const columns: DataTableColumn<Template>[] = [
  {
    id: "name",
    header: "Template",
    sortField: "key",
    cell: (template) => (
      <div className="min-w-0">
        <Link
          href={`/templates/${template.id}`}
          className="font-medium hover:underline"
          onClick={(event) => {
            event.stopPropagation();
          }}
        >
          {template.name}
        </Link>
        <p className="font-mono text-xs text-muted-foreground">{template.key}</p>
      </div>
    ),
  },
  {
    id: "category",
    header: "Category",
    cell: (template) => (
      <StatusBadge
        status={template.category}
        tone={template.category === "MARKETING" ? "brand" : "neutral"}
      />
    ),
    className: "hidden md:table-cell",
  },
  {
    id: "status",
    header: "Status",
    cell: (template) => <TemplateStatusBadge template={template} />,
  },
  {
    id: "updated",
    header: "Updated",
    cell: (template) => (
      <span className="text-muted-foreground">{formatRelative(template.updatedAt)}</span>
    ),
    className: "text-right",
  },
];

export function TemplatesPage() {
  const router = useRouter();
  const list = useListParams(["category", "tab"], { sortable: TEMPLATE_SORT_FIELDS });
  const { page, size, q, sort, filters, setFilter } = list;
  const tab = filters.tab === "partials" ? "partials" : "templates";
  const { data, error, isLoading, mutate } = useTemplates(
    tab === "templates"
      ? { page, size, category: filters.category, q: q || undefined, sort: toSortParam(sort) }
      : null,
  );

  return (
    <>
      <PageHeader
        title="Templates"
        info={<InfoTip term="template" label="About templates" />}
        actions={
          <Can permission="templates:write">
            {tab === "templates" ? <NewTemplateDialog /> : <NewPartialDialog />}
          </Can>
        }
      />
      <Tabs
        value={tab}
        onValueChange={(value) => {
          setFilter("tab", value === "partials" ? "partials" : "");
        }}
      >
        <TabsList className="mb-3">
          <TabsTrigger value="templates">Templates</TabsTrigger>
          <TabsTrigger value="partials">Partials &amp; layouts</TabsTrigger>
        </TabsList>
        <TabsContent value="templates">
          <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center">
            <SearchInput
              value={q}
              onSearch={list.setQuery}
              placeholder="Key prefix or template ID"
              label="Search templates"
            />
            <NativeSelect
              aria-label="Category"
              value={filters.category}
              onChange={(event) => {
                setFilter("category", event.target.value);
              }}
            >
              <NativeSelectOption value="">All categories</NativeSelectOption>
              <NativeSelectOption value="TRANSACTIONAL">Transactional</NativeSelectOption>
              <NativeSelectOption value="MARKETING">Marketing</NativeSelectOption>
            </NativeSelect>
          </div>
          <DataTable
            columns={columns}
            data={data?.items}
            getRowId={(template) => template.id}
            isLoading={isLoading}
            error={error}
            onRetry={() => void mutate()}
            onRowClick={(template) => {
              router.push(`/templates/${template.id}`);
            }}
            pagination={
              <ListPagination
                label="Templates pagination"
                meta={data?.page}
                itemCount={data?.items.length ?? 0}
                {...list.pagination}
              />
            }
            caption="Templates"
            sort={sort}
            onSortChange={list.setSort}
            empty={
              <EmptyState
                icon={FileCode2}
                title={q || filters.category ? "No matching templates" : "No templates yet"}
                description="Write the emails you send from the API, sequences and campaigns."
                action={
                  q || filters.category ? undefined : (
                    <Can permission="templates:write">
                      <NewTemplateDialog label="Create your first template" />
                    </Can>
                  )
                }
              />
            }
          />
        </TabsContent>
        <TabsContent value="partials">
          <PartialsList page={page} size={size} onPageChange={list.setPage} />
        </TabsContent>
      </Tabs>
    </>
  );
}
