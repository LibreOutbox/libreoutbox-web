import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { summarizeOffsetPage, type PageMeta } from "@/lib/api/pagination";
import { formatNumber } from "@/lib/format";
import { isNullish } from "@/lib/nullish";

type ListPaginationProps = {
  /** The `page` of the latest response; nothing renders until it is known. */
  meta: PageMeta | undefined;
  itemCount: number;
  /** Offset lists: go to a zero-based page. */
  onPageChange?: (page: number) => void;
  /** Cursor lists: load the page after `cursor`. */
  onNextCursor?: (cursor: string) => void;
  onPreviousCursor?: () => void;
  hasPreviousCursor?: boolean;
  label?: string;
};

/**
 * Previous/next controls for every server-paginated list. The mode follows the page shape: offset
 * pages (with a page number) show "Page 2 of 12 · 230 total", or "Showing 21–40" when the server does
 * not count; cursor pages (no page number) only move forwards and back.
 */
export function ListPagination({
  meta,
  itemCount,
  onPageChange,
  onNextCursor,
  onPreviousCursor,
  hasPreviousCursor = false,
  label = "Pagination",
}: ListPaginationProps) {
  if (!meta) {
    return null;
  }

  const cursorMode = isNullish(meta.number);
  const summary = cursorMode ? null : summarizeOffsetPage(meta, itemCount);
  const hasPrevious = summary ? summary.hasPrevious : hasPreviousCursor;
  const nextCursor = meta.nextCursor ?? null;
  const hasNext = cursorMode ? meta.hasNext && nextCursor !== null : meta.hasNext;

  if (!hasPrevious && !hasNext) {
    return summary?.totalElements ? (
      <p className="pt-3 text-xs text-muted-foreground">
        {formatNumber(summary.totalElements)} total
      </p>
    ) : null;
  }

  function previous() {
    if (summary) {
      onPageChange?.(summary.page - 1);
    } else {
      onPreviousCursor?.();
    }
  }

  function next() {
    if (summary) {
      onPageChange?.(summary.page + 1);
    } else if (nextCursor !== null) {
      onNextCursor?.(nextCursor);
    }
  }

  return (
    <nav aria-label={label} className="flex items-center justify-between gap-2 pt-3">
      <p className="text-xs text-muted-foreground" aria-live="polite">
        {summary ? describeOffset(summary) : null}
      </p>
      <div className="flex gap-1">
        <Button
          variant="outline"
          className="min-h-10 sm:min-h-8"
          size="sm"
          onClick={previous}
          disabled={!hasPrevious}
        >
          <ChevronLeft data-icon="inline-start" aria-hidden />
          Previous
        </Button>
        <Button
          variant="outline"
          className="min-h-10 sm:min-h-8"
          size="sm"
          onClick={next}
          disabled={!hasNext}
        >
          Next
          <ChevronRight data-icon="inline-end" aria-hidden />
        </Button>
      </div>
    </nav>
  );
}

function describeOffset(summary: ReturnType<typeof summarizeOffsetPage>): string {
  if (summary.totalPages !== null && summary.totalElements !== null) {
    return `Page ${String(summary.page + 1)} of ${String(Math.max(summary.totalPages, 1))} · ${formatNumber(summary.totalElements)} total`;
  }

  if (summary.firstItem === 0) {
    return `Page ${String(summary.page + 1)}`;
  }

  return `Showing ${formatNumber(summary.firstItem)}–${formatNumber(summary.lastItem)}`;
}
