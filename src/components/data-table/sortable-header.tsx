import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import type { ReactNode } from "react";

import { nextSort, type SortState } from "@/lib/api/pagination";

type SortableHeaderProps = {
  field: string;
  sort: SortState | null;
  onSortChange: (sort: SortState | null) => void;
  children: ReactNode;
};

/** A column header that cycles the server-side sort: ascending, descending, default order. */
export function SortableHeader({ field, sort, onSortChange, children }: SortableHeaderProps) {
  const direction = sort?.field === field ? sort.direction : null;
  const Icon = direction === "asc" ? ArrowUp : direction === "desc" ? ArrowDown : ArrowUpDown;

  return (
    <button
      type="button"
      className="-mx-1 inline-flex items-center gap-1 rounded px-1 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      onClick={() => {
        onSortChange(nextSort(sort, field));
      }}
    >
      {children}
      <Icon className="size-3" aria-hidden />
      <span className="sr-only">
        {direction === "asc"
          ? "(sorted ascending)"
          : direction === "desc"
            ? "(sorted descending)"
            : "(sort)"}
      </span>
    </button>
  );
}
