"use client";

import { PanelsTopLeft } from "lucide-react";

import { CommandMenuButton } from "@/components/command-menu-button";
import { DocsLink } from "@/components/docs-link";
import { CommandGroup, CommandItem } from "@/components/ui/command";
import { DOCS_PAGES } from "@/lib/docs";

import type { Partial } from "../api/types";

type LayoutsMenuProps = {
  layouts: readonly Pick<Partial, "key" | "name">[];
  /** Called with the key to insert. */
  onInsert: (key: string) => void;
  disabled?: boolean;
};

/**
 * Wraps content in a layout, listed by name: `{{#> key}}…{{/key}}` around the selection, or with
 * the cursor inside when nothing is selected.
 */
export function LayoutsMenu({ layouts, onInsert, disabled }: LayoutsMenuProps) {
  return (
    <CommandMenuButton
      label="Layout"
      icon={<PanelsTopLeft data-icon="inline-start" aria-hidden />}
      searchPlaceholder="Search layouts"
      emptyText="No matching layout."
      disabled={disabled}
      compact
      footer={
        <span className="flex flex-wrap justify-between gap-2 text-muted-foreground">
          <span>Wraps the selection, if any.</span>
          <DocsLink page={DOCS_PAGES.layouts} className="underline">
            About layouts
          </DocsLink>
        </span>
      }
    >
      {(choose) => (
        <CommandGroup heading="Layouts">
          {layouts.length === 0 ? (
            <p className="px-2 py-1.5 text-xs text-muted-foreground">
              No layouts yet. A layout is a partial containing {"{{> @partial-block}}"}.
            </p>
          ) : null}
          {layouts.map((layout) => (
            <CommandItem
              key={layout.key}
              value={`${layout.name} ${layout.key}`}
              onSelect={() => {
                choose(() => {
                  onInsert(layout.key);
                });
              }}
            >
              <span className="flex min-w-0 flex-col">
                <span className="truncate">{layout.name}</span>
                <code className="truncate text-xs text-muted-foreground">{`{{#> ${layout.key}}} … {{/${layout.key}}}`}</code>
              </span>
            </CommandItem>
          ))}
        </CommandGroup>
      )}
    </CommandMenuButton>
  );
}
