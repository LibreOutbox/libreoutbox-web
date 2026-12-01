"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import {
  clampPageParams,
  formatSort,
  parseSort,
  popCursor,
  pushCursor,
  type SortState,
} from "@/lib/api/pagination";

type ListParamsOptions = {
  /** The endpoint's sortable fields (its allow-list); other `sort` values in the URL are ignored. */
  sortable?: readonly string[];
};

const NO_SORTABLE_FIELDS: readonly string[] = [];

/**
 * List state kept in the URL so it survives reloads and can be shared: `page` and `size` (offset
 * lists), `cursor` (cursor lists), `q` (search), `sort` (`field,direction`) and named filters.
 * Changing the search, a filter or the sort goes back to the first page.
 *
 * Cursor lists cannot jump back, so the cursors of the pages already seen are kept in memory for
 * "Previous"; after a reload "Previous" returns to the first page.
 */
export function useListParams<const F extends string>(
  filterNames: readonly F[] = [],
  { sortable = NO_SORTABLE_FIELDS }: ListParamsOptions = {},
) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [cursorHistory, setCursorHistory] = useState<string[]>([]);
  const { page, size } = clampPageParams(
    searchParams.get("page") ?? 0,
    searchParams.get("size") ?? undefined,
  );
  const q = searchParams.get("q") ?? "";
  const cursor = searchParams.get("cursor") ?? "";
  const sort = parseSort(searchParams.get("sort"), sortable);
  const filters = Object.fromEntries(
    filterNames.map((name) => [name, searchParams.get(name) ?? ""]),
  ) as Record<F, string>;

  function update(changes: Record<string, string | number | null | undefined>) {
    const next = new URLSearchParams(searchParams.toString());

    for (const [key, value] of Object.entries(changes)) {
      if (
        value === null ||
        value === undefined ||
        value === "" ||
        (key === "page" && value === 0)
      ) {
        next.delete(key);
      } else {
        next.set(key, String(value));
      }
    }

    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  /** Back to the first page of a changed result set. */
  function restart(changes: Record<string, string | null | undefined>) {
    setCursorHistory([]);
    update({ ...changes, page: 0, cursor: null });
  }

  return {
    page,
    size,
    q,
    cursor,
    sort,
    filters,
    /** Whether a search or filter narrows the list (to tell "no matches" from "nothing yet"). */
    isFiltered: Boolean(q) || Object.values<string>(filters).some(Boolean),
    setPage: (nextPage: number) => {
      update({ page: Math.max(0, nextPage) });
    },
    setQuery: (value: string) => {
      restart({ q: value.trim() });
    },
    setFilter: (name: F, value: string) => {
      restart({ [name]: value });
    },
    setSort: (next: SortState | null) => {
      restart({ sort: formatSort(next) });
    },
    /** Props for `ListPagination`, for offset and cursor lists alike. */
    pagination: {
      onPageChange: (nextPage: number) => {
        update({ page: Math.max(0, nextPage) });
      },
      hasPreviousCursor: cursor !== "",
      onNextCursor: (nextCursor: string) => {
        setCursorHistory((history) => pushCursor(history, cursor));
        update({ cursor: nextCursor });
      },
      onPreviousCursor: () => {
        const { previous, history } = popCursor(cursorHistory);
        setCursorHistory(history);
        update({ cursor: previous });
      },
    },
  };
}

export type ListParams = ReturnType<typeof useListParams>;
