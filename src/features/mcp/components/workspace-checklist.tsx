"use client";

import { useId } from "react";

import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { ROLE_LABELS, type Role } from "@/lib/auth/permissions";
import { cn } from "@/lib/utils";

export type WorkspaceOption = { id: string; name: string; role?: Role; hint?: string };

/** From this many workspaces on, the list offers "Select all" with a selected count. */
const SELECT_ALL_FROM = 4;

type WorkspaceChecklistProps = {
  options: readonly WorkspaceOption[];
  value: readonly string[];
  onChange: (workspaceIds: string[]) => void;
  disabled?: boolean;
  invalid?: boolean;
  /** Id of the error message, linked for screen readers. */
  errorId?: string;
  label: string;
};

/**
 * Selectable workspace rows: a checkbox on the first line of the name and the user's role as a
 * muted badge, the whole row a label. Long lists scroll inside the box and offer "Select all".
 */
export function WorkspaceChecklist({
  options,
  value,
  onChange,
  disabled,
  invalid,
  errorId,
  label,
}: WorkspaceChecklistProps) {
  const idPrefix = useId();
  const selected = new Set(value);
  const selectedCount = options.filter((option) => selected.has(option.id)).length;
  const allSelected = selectedCount === options.length;
  const describedBy = invalid ? errorId : undefined;

  function toggle(id: string, checked: boolean) {
    const next = new Set(value);

    if (checked) {
      next.add(id);
    } else {
      next.delete(id);
    }

    onChange(options.map((option) => option.id).filter((optionId) => next.has(optionId)));
  }

  return (
    <div className="overflow-hidden rounded-lg border">
      {options.length >= SELECT_ALL_FROM ? (
        <div className="flex items-center gap-3 border-b bg-muted/40 pr-3">
          <label
            htmlFor={`${idPrefix}-all`}
            className={cn(
              "flex min-w-0 flex-1 cursor-pointer items-center gap-3 py-2 pl-3 text-sm font-medium",
              disabled && "cursor-not-allowed opacity-60",
            )}
          >
            <Checkbox
              id={`${idPrefix}-all`}
              checked={allSelected ? true : selectedCount > 0 ? "indeterminate" : false}
              disabled={disabled}
              aria-describedby={describedBy}
              onCheckedChange={() => {
                onChange(allSelected ? [] : options.map((option) => option.id));
              }}
            />
            Select all
          </label>
          <span className="shrink-0 text-xs text-muted-foreground tabular-nums" aria-live="polite">
            {selectedCount} of {options.length} selected
          </span>
        </div>
      ) : null}
      <ul
        aria-label={label}
        aria-describedby={describedBy}
        className="max-h-60 divide-y overflow-y-auto overscroll-contain"
      >
        {options.map((option) => {
          const id = `${idPrefix}-${option.id}`;
          const checked = selected.has(option.id);
          const secondary = option.hint ?? (option.role ? ROLE_LABELS[option.role] : null);

          return (
            <li key={option.id}>
              <label
                htmlFor={id}
                className={cn(
                  "flex cursor-pointer items-start gap-3 px-3 py-2.5 text-sm transition-colors hover:bg-muted/50",
                  checked && "bg-muted/30",
                  disabled && "cursor-not-allowed opacity-60",
                )}
              >
                <span className="flex h-5 items-center">
                  <Checkbox
                    id={id}
                    checked={checked}
                    disabled={disabled}
                    aria-invalid={invalid || undefined}
                    onCheckedChange={(next) => {
                      toggle(option.id, next === true);
                    }}
                  />
                </span>
                <span className="min-w-0 flex-1 leading-5 font-medium break-words">
                  {option.name}
                </span>
                {secondary ? (
                  <Badge variant="secondary" className="font-normal text-muted-foreground">
                    <span className="sr-only">, </span>
                    {secondary}
                  </Badge>
                ) : null}
              </label>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
