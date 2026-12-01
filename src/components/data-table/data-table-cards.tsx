"use client";

import type { DataTableColumn } from "./data-table";
import { mobileRoleOf } from "./mobile-role";

type DataTableCardsProps<T> = {
  columns: readonly DataTableColumn<T>[];
  rows: readonly T[];
  getRowId: (row: T) => string;
  onRowClick?: (row: T) => void;
  caption?: string;
};

/**
 * The phone layout of {@link DataTable}: one card per row with the primary column as its title,
 * the other columns as labelled values and the actions at the bottom. No horizontal scrolling.
 */
export function DataTableCards<T>({
  columns,
  rows,
  getRowId,
  onRowClick,
  caption,
}: DataTableCardsProps<T>) {
  const primary = columns.filter((column, index) => mobileRoleOf(column, index) === "primary");
  const meta = columns.filter((column, index) => mobileRoleOf(column, index) === "meta");
  const actions = columns.filter((column, index) => mobileRoleOf(column, index) === "actions");

  return (
    <ul className="grid gap-2" aria-label={caption}>
      {rows.map((row) => (
        <li
          key={getRowId(row)}
          className="rounded-lg border bg-card p-3 text-sm"
          onClick={
            onRowClick
              ? () => {
                  onRowClick(row);
                }
              : undefined
          }
        >
          {primary.map((column) => (
            <div
              key={column.id}
              className="min-w-0 font-medium break-words [&_a]:inline-flex [&_a]:min-h-10 [&_a]:items-center"
            >
              {column.cell(row)}
            </div>
          ))}
          {meta.length > 0 ? (
            <dl className="mt-2 grid grid-cols-[minmax(6rem,auto)_minmax(0,1fr)] gap-x-3 gap-y-1.5 text-xs">
              {meta.map((column) => (
                <div key={column.id} className="contents">
                  <dt className="text-muted-foreground">{column.header}</dt>
                  <dd className="min-w-0 break-words">{column.cell(row)}</dd>
                </div>
              ))}
            </dl>
          ) : null}
          {actions.length > 0 ? (
            <div
              className="mt-2 flex flex-wrap justify-end gap-2 border-t pt-2"
              onClick={(event) => {
                event.stopPropagation();
              }}
            >
              {actions.map((column) => (
                <div key={column.id}>{column.cell(row)}</div>
              ))}
            </div>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
