"use client";

import { Puzzle } from "lucide-react";
import Link from "next/link";

import { CommandMenuButton } from "@/components/command-menu-button";
import { DocsLink } from "@/components/docs-link";
import { CommandGroup, CommandItem } from "@/components/ui/command";
import { DOCS_PAGES } from "@/lib/docs";

import type { Partial } from "../api/types";

type PartialsMenuProps = {
  partials: readonly Pick<Partial, "key" | "name">[];
  /** Called with the key to insert. */
  onInsert: (key: string) => void;
  /** Inside a layout: also offer `{{> @partial-block}}`, where the wrapped content goes. */
  onInsertContentSlot?: () => void;
  disabled?: boolean;
};

/** Inserts `{{> key}}` for a partial, listed by name (layouts have their own menu). */
export function PartialsMenu({
  partials,
  onInsert,
  onInsertContentSlot,
  disabled,
}: PartialsMenuProps) {
  return (
    <CommandMenuButton
      label="Partial"
      icon={<Puzzle data-icon="inline-start" aria-hidden />}
      searchPlaceholder="Search partials"
      emptyText="No matching partial."
      disabled={disabled}
      compact
      footer={
        <span className="flex flex-wrap justify-between gap-2 text-muted-foreground">
          <Link href="/templates?tab=partials" className="underline">
            Manage partials
          </Link>
          <DocsLink page={DOCS_PAGES.partials} className="underline">
            About partials
          </DocsLink>
        </span>
      }
    >
      {(choose) => (
        <>
          {onInsertContentSlot ? (
            <CommandGroup heading="Layout">
              <CommandItem
                value="@partial-block content slot"
                onSelect={() => {
                  choose(onInsertContentSlot);
                }}
              >
                <span className="flex flex-col">
                  <code className="text-xs">{"{{> @partial-block}}"}</code>
                  <span className="text-xs text-muted-foreground">
                    Where a template&apos;s content goes when it uses this as a layout
                  </span>
                </span>
              </CommandItem>
            </CommandGroup>
          ) : null}
          <CommandGroup heading="Partials">
            {partials.length === 0 ? (
              <p className="px-2 py-1.5 text-xs text-muted-foreground">
                No partials yet. Create reusable headers and footers under Partials.
              </p>
            ) : null}
            {partials.map((partial) => (
              <CommandItem
                key={partial.key}
                value={`${partial.name} ${partial.key}`}
                onSelect={() => {
                  choose(() => {
                    onInsert(partial.key);
                  });
                }}
              >
                <span className="flex min-w-0 flex-col">
                  <span className="truncate">{partial.name}</span>
                  <code className="truncate text-xs text-muted-foreground">{`{{> ${partial.key}}}`}</code>
                </span>
              </CommandItem>
            ))}
          </CommandGroup>
        </>
      )}
    </CommandMenuButton>
  );
}
