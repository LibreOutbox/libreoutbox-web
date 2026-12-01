/**
 * The API's common page shape and pure helpers for both kinds of lists:
 *
 * - offset lists (`page`, `size`, `sort`): small per-workspace tables. `page.number` is set;
 *   `page.totalElements` is null where the server does not count (contacts, suppressions).
 * - cursor lists (`cursor`, `size`): tables that grow with sending volume (messages, events, activity,
 *   runs, recipients, audience members, audit log). `page.number` and `page.totalElements` are null;
 *   `page.nextCursor` fetches the next page.
 */
import type { Schema } from "./openapi";

export const DEFAULT_PAGE_SIZE = 20;
/** The server rejects larger pages. */
export const MAX_PAGE_SIZE = 100;

export type PageMeta = Schema<"PageMetadata">;
export type Paged<T> = { items: T[]; page: PageMeta };

export type SortDirection = "asc" | "desc";
export type SortState = { field: string; direction: SortDirection };

/** Clamp user-provided page parameters (for example from the URL) to the contract's limits. */
export function clampPageParams(page: unknown, size: unknown): { page: number; size: number } {
  const parsedPage = Number(page);
  const parsedSize = Number(size);

  return {
    page: Number.isInteger(parsedPage) && parsedPage >= 0 ? parsedPage : 0,
    size:
      Number.isInteger(parsedSize) && parsedSize > 0
        ? Math.min(parsedSize, MAX_PAGE_SIZE)
        : DEFAULT_PAGE_SIZE,
  };
}

/**
 * Parses `field,direction` (the server's `sort` format) and keeps it only when the field is in the
 * endpoint's allow-list; anything else falls back to the server's default order (null).
 */
export function parseSort(value: string | null | undefined, allowed: readonly string[]) {
  if (!value) {
    return null;
  }

  const [field = "", direction = "asc"] = value.split(",");

  if (!allowed.includes(field) || (direction !== "asc" && direction !== "desc")) {
    return null;
  }

  return { field, direction } satisfies SortState;
}

/** The URL form of a sort (`field,direction`), or undefined for the default order. */
export function formatSort(sort: SortState | null): string | undefined {
  return sort ? `${sort.field},${sort.direction}` : undefined;
}

/** The API's `sort` parameter (`["field,direction"]`), or undefined for the default order. */
export function toSortParam(sort: SortState | null): string[] | undefined {
  const value = formatSort(sort);

  return value ? [value] : undefined;
}

/** The next sort when a column header is clicked: ascending, then descending, then the default. */
export function nextSort(current: SortState | null, field: string): SortState | null {
  if (current?.field !== field) {
    return { field, direction: "asc" };
  }

  return current.direction === "asc" ? { field, direction: "desc" } : null;
}

export type OffsetPageSummary = {
  /** Zero-based page number. */
  page: number;
  hasPrevious: boolean;
  hasNext: boolean;
  /** One-based positions of the first and last item on this page (0 when it is empty). */
  firstItem: number;
  lastItem: number;
  /** Null when the server does not count the list. */
  totalElements: number | null;
  totalPages: number | null;
};

/** Describes an offset page for the pagination controls, with or without a known total. */
export function summarizeOffsetPage(meta: PageMeta, itemCount: number): OffsetPageSummary {
  const page = meta.number ?? 0;
  const size = Math.max(meta.size, 1);
  const totalElements = meta.totalElements ?? null;
  const firstItem = itemCount > 0 ? page * size + 1 : 0;

  return {
    page,
    hasPrevious: page > 0,
    hasNext: meta.hasNext,
    firstItem,
    lastItem: itemCount > 0 ? firstItem + itemCount - 1 : 0,
    totalElements,
    totalPages: totalElements === null ? null : Math.ceil(totalElements / size),
  };
}

/**
 * History of cursor pages for previous/next navigation: each entry is the cursor that loaded a page
 * the user left (empty string for the first page).
 */
export function pushCursor(history: readonly string[], current: string): string[] {
  return [...history, current];
}

export function popCursor(history: readonly string[]): { previous: string; history: string[] } {
  return { previous: history.at(-1) ?? "", history: history.slice(0, -1) };
}

/** Flattens the pages of an infinite cursor list and tells whether another page exists. */
export function flattenCursorPages<T>(pages: readonly Paged<T>[] | undefined) {
  const items = (pages ?? []).flatMap((page) => page.items);
  const last = pages?.at(-1);

  return { items, hasMore: Boolean(last?.page.hasNext && last.page.nextCursor) };
}
