"use client";

import { Braces } from "lucide-react";

import { CommandMenuButton } from "@/components/command-menu-button";
import { DocsLink } from "@/components/docs-link";
import { CommandGroup, CommandItem } from "@/components/ui/command";
import { Spinner } from "@/components/ui/spinner";
import { DOCS_PAGES } from "@/lib/docs";

import type { VariableGroup, VariableOption } from "../lib/variable-tree";

type VariablesMenuProps = {
  groups: readonly VariableGroup[];
  loading?: boolean;
  /** The server cut the list; very large contacts or data show only the first paths. */
  truncated?: boolean;
  onInsert: (variable: VariableOption) => void;
  disabled?: boolean;
};

/**
 * Inserts a variable detected from the preview contact and data, grouped by source with its type.
 * Lists insert an `#each` block.
 */
export function VariablesMenu({
  groups,
  loading,
  truncated,
  onInsert,
  disabled,
}: VariablesMenuProps) {
  return (
    <CommandMenuButton
      label="Variable"
      icon={<Braces data-icon="inline-start" aria-hidden />}
      searchPlaceholder="Search variables"
      emptyText="No matching variable."
      disabled={disabled}
      compact
      footer={
        <span className="flex flex-wrap items-center justify-between gap-2 text-muted-foreground">
          <span>
            {truncated ? "Only the first 500 paths are listed. " : ""}
            From the preview contact and data.
          </span>
          <DocsLink page={DOCS_PAGES.personaliseTemplates} className="underline">
            Personalisation guide
          </DocsLink>
        </span>
      }
    >
      {(choose) => (
        <>
          {loading ? (
            <p
              role="status"
              className="flex items-center gap-2 px-3 py-2 text-xs text-muted-foreground"
            >
              <Spinner aria-hidden /> Loading variables…
            </p>
          ) : null}
          {groups.map((group) =>
            group.variables.length > 0 ? (
              <CommandGroup key={group.key} heading={group.label}>
                {group.variables.map((variable) => (
                  <CommandItem
                    key={variable.path}
                    value={variable.path}
                    onSelect={() => {
                      choose(() => {
                        onInsert(variable);
                      });
                    }}
                  >
                    <span className="flex min-w-0 flex-1 flex-col">
                      <code className="truncate text-xs">{variable.path}</code>
                      {variable.hint ? (
                        <span className="text-xs text-muted-foreground">{variable.hint}</span>
                      ) : null}
                    </span>
                    <span className="rounded bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground">
                      {variable.type}
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : group.key === "data" ? (
              <CommandGroup key={group.key} heading={group.label}>
                <p className="px-2 py-1.5 text-xs text-muted-foreground">
                  Add keys to the preview data to list them here.
                </p>
              </CommandGroup>
            ) : null,
          )}
        </>
      )}
    </CommandMenuButton>
  );
}
