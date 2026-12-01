"use client";

import { createColumnHelper, tableFeatures, useTable } from "@tanstack/react-table";
import type { ReactNode } from "react";

import { ErrorState } from "@/components/error-state";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useIsMobile } from "@/hooks/use-mobile";
import type { SortState } from "@/lib/api/pagination";
import { cn } from "@/lib/utils";

import { DataTableCards } from "./data-table-cards";
import { DataTableSkeleton } from "./data-table-skeleton";
import { DataTableSortSelect } from "./data-table-sort-select";
import type { MobileRole } from "./mobile-role";
import { SortableHeader } from "./sortable-header";

export type DataTableColumn<T> = {
  id: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  /** Applied to both the header and the cells (width, alignment, responsive visibility). */
  className?: string;
  /** Placement in the phone card layout (default: first column is the title, `actions` the footer). */
  mobile?: MobileRole;
  /** The server-side sort field of this column (only fields in the endpoint's allow-list). */
  sortField?: string;
};

type DataTableProps<T extends object> = {
  columns: readonly DataTableColumn<T>[];
  data: readonly T[] | undefined;
  getRowId: (row: T) => string;
  isLoading?: boolean;
  error?: unknown;
  onRetry?: () => void;
  /** Rendered instead of the table when there are no rows. */
  empty: ReactNode;
  /** Mouse convenience; keep a real link in a cell for keyboard and screen-reader users. */
  onRowClick?: (row: T) => void;
  caption?: string;
  /** Current server-side sort (for example from `useListParams`). */
  sort?: SortState | null;
  onSortChange?: (sort: SortState | null) => void;
  /** Rendered below the rows, for example `ListPagination`. */
  pagination?: ReactNode;
};

const features = tableFeatures({});
const NO_ROWS: readonly never[] = [];

/**
 * Dense table with loading, error and empty states (server-side pagination lives outside). On
 * phones the rows render as cards instead, so nothing scrolls horizontally.
 */
export function DataTable<T extends object>({
  columns,
  data,
  getRowId,
  isLoading,
  error,
  onRetry,
  empty,
  onRowClick,
  caption,
  sort = null,
  onSortChange,
  pagination,
}: DataTableProps<T>) {
  const helper = createColumnHelper<typeof features, T>();
  const tableColumns = helper.columns(
    columns.map((column) =>
      helper.display({
        id: column.id,
        header: () => column.header,
        cell: ({ row }) => column.cell(row.original),
        meta: { className: column.className },
      }),
    ),
  );
  const isMobile = useIsMobile();
  const columnsById = new Map(columns.map((column) => [column.id, column]));
  const table = useTable({
    features,
    columns: tableColumns,
    data: data ?? NO_ROWS,
    getRowId: (row) => getRowId(row),
  });

  // Like the cells, headers render from the latest definitions so the sort state is never stale.
  function renderHeader(column: DataTableColumn<T> | undefined) {
    if (!column) {
      return null;
    }

    if (column.sortField && onSortChange) {
      return (
        <SortableHeader field={column.sortField} sort={sort} onSortChange={onSortChange}>
          {column.header}
        </SortableHeader>
      );
    }

    return column.header;
  }

  if (error && !data) {
    return <ErrorState error={error} onRetry={onRetry} />;
  }

  if (isLoading && !data) {
    return <DataTableSkeleton columns={columns.length} />;
  }

  if (!data || data.length === 0) {
    // A page past the end is empty too: keep the controls so the user can go back.
    return (
      <>
        {empty}
        {pagination}
      </>
    );
  }

  if (isMobile) {
    const sortOptions = columns.flatMap((column) =>
      column.sortField && typeof column.header === "string"
        ? [{ field: column.sortField, label: column.header }]
        : [],
    );

    return (
      <>
        {onSortChange && sortOptions.length > 0 ? (
          <DataTableSortSelect options={sortOptions} sort={sort} onSortChange={onSortChange} />
        ) : null}
        <DataTableCards
          columns={columns}
          rows={data}
          getRowId={getRowId}
          onRowClick={onRowClick}
          caption={caption}
        />
        {pagination}
      </>
    );
  }

  return (
    <>
      <div className="overflow-hidden rounded-lg border">
        <Table>
          {caption ? <caption className="sr-only">{caption}</caption> : null}
          <TableHeader className="bg-muted/40">
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id} className="hover:bg-transparent">
                {group.headers.map((header) => (
                  <TableHead
                    key={header.id}
                    aria-sort={ariaSort(columnsById.get(header.column.id)?.sortField, sort)}
                    className={cn(
                      "h-9 text-xs font-medium text-muted-foreground",
                      columnClass(header.column.columnDef.meta),
                    )}
                  >
                    {renderHeader(columnsById.get(header.column.id))}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.map((row) => (
              <TableRow
                key={row.id}
                className={cn(onRowClick && "cursor-pointer")}
                onClick={
                  onRowClick
                    ? () => {
                        onRowClick(row.original);
                      }
                    : undefined
                }
              >
                {row.getAllCells().map((cell) => (
                  <TableCell
                    key={cell.id}
                    className={cn("py-2.5", columnClass(cell.column.columnDef.meta))}
                  >
                    {/* Render from the latest column definitions: the table instance caches its
                      columns, so cells rendered through it could keep stale callbacks. */}
                    {columnsById.get(cell.column.id)?.cell(row.original)}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      {pagination}
    </>
  );
}

function columnClass(meta: unknown): string | undefined {
  if (
    typeof meta === "object" &&
    meta !== null &&
    "className" in meta &&
    typeof meta.className === "string"
  ) {
    return meta.className;
  }

  return undefined;
}

function ariaSort(field: string | undefined, sort: SortState | null) {
  if (!field || sort?.field !== field) {
    return undefined;
  }

  return sort.direction === "asc" ? "ascending" : "descending";
}
