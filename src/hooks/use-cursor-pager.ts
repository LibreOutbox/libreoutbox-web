"use client";

import { useState } from "react";

import { popCursor, pushCursor } from "@/lib/api/pagination";

/**
 * Previous/next state of a cursor list kept in memory, for lists embedded in a page (a card or a
 * sheet) whose position does not belong in the URL. Pages use `useListParams` instead.
 */
export function useCursorPager() {
  const [state, setState] = useState<{ cursor: string; history: string[] }>({
    cursor: "",
    history: [],
  });

  return {
    cursor: state.cursor,
    /** Back to the first page, for example after a filter changed. */
    reset: () => {
      setState({ cursor: "", history: [] });
    },
    /** Props for `ListPagination`. */
    pagination: {
      hasPreviousCursor: state.cursor !== "",
      onNextCursor: (nextCursor: string) => {
        setState(({ cursor, history }) => ({
          cursor: nextCursor,
          history: pushCursor(history, cursor),
        }));
      },
      onPreviousCursor: () => {
        setState(({ history }) => {
          const { previous, history: rest } = popCursor(history);

          return { cursor: previous, history: rest };
        });
      },
    },
  };
}
