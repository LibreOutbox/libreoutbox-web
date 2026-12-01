"use client";

import { AlertCircle, ChevronRight, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

import type { ValidationIssue } from "../lib/validation";

type StepListItemProps = {
  icon: LucideIcon;
  /** Step type or "Trigger". */
  kind: string;
  title: ReactNode;
  summary: string;
  /** Where each branch continues, for example "next → delay_2". */
  branches?: readonly { label: string; target: string | null }[];
  issues: readonly ValidationIssue[];
  onEdit: () => void;
};

/** One tappable entry of the phone step list; it opens the step's editor. */
export function StepListItem({
  icon: Icon,
  kind,
  title,
  summary,
  branches = [],
  issues,
  onEdit,
}: StepListItemProps) {
  const hasError = issues.some((issue) => issue.severity === "error");

  return (
    <button
      type="button"
      onClick={onEdit}
      className={cn(
        "flex w-full items-start gap-3 rounded-lg border bg-card p-3 text-left shadow-xs transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
        hasError && "border-destructive",
      )}
    >
      <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-brand/12 text-brand">
        <Icon className="size-4" aria-hidden />
      </span>
      <span className="min-w-0 flex-1 space-y-0.5">
        <span className="block text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
          {kind}
        </span>
        <span className="block truncate font-mono text-sm font-medium">{title}</span>
        <span className="block text-xs text-muted-foreground">{summary}</span>
        {branches.length > 0 ? (
          <span className="flex flex-wrap gap-x-3 gap-y-0.5 pt-1 text-xs">
            {branches.map((branch) => (
              <span key={branch.label} className="text-muted-foreground">
                {branch.label} →{" "}
                <span className="font-mono text-foreground">{branch.target ?? "end"}</span>
              </span>
            ))}
          </span>
        ) : null}
        {issues.length > 0 ? (
          <span
            className={cn(
              "flex items-center gap-1 pt-1 text-xs",
              hasError ? "text-destructive" : "text-warning-foreground dark:text-warning",
            )}
          >
            <AlertCircle className="size-3.5" aria-hidden />
            {issues.length} problem{issues.length === 1 ? "" : "s"}
          </span>
        ) : null}
      </span>
      <ChevronRight className="mt-2 size-4 shrink-0 text-muted-foreground" aria-hidden />
    </button>
  );
}
