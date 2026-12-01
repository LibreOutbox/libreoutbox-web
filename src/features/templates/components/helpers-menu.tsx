"use client";

import { SquareFunction } from "lucide-react";

import { CommandMenuButton } from "@/components/command-menu-button";
import { DocsLink } from "@/components/docs-link";
import { CommandGroup, CommandItem } from "@/components/ui/command";
import { DOCS_PAGES } from "@/lib/docs";

import {
  HELPER_KIND_LABELS,
  TEMPLATE_HELPERS,
  type HelperKind,
  type TemplateHelper,
} from "../lib/helper-catalog";

const KINDS: readonly HelperKind[] = ["block", "condition", "inline"];

type HelpersMenuProps = { onInsert: (helper: TemplateHelper) => void; disabled?: boolean };

/**
 * Inserts one of the renderer's helpers. Blocks get open and close tags around the selection;
 * the first argument is selected to type over.
 */
export function HelpersMenu({ onInsert, disabled }: HelpersMenuProps) {
  return (
    <CommandMenuButton
      label="Helper"
      icon={<SquareFunction data-icon="inline-start" aria-hidden />}
      searchPlaceholder="Search helpers"
      emptyText="No matching helper."
      disabled={disabled}
      compact
      footer={
        <DocsLink page={DOCS_PAGES.templateHelpers} className="text-muted-foreground underline">
          Helper reference
        </DocsLink>
      }
    >
      {(choose) =>
        KINDS.map((kind) => (
          <CommandGroup key={kind} heading={HELPER_KIND_LABELS[kind]}>
            {TEMPLATE_HELPERS.filter((helper) => helper.kind === kind).map((helper) => (
              <CommandItem
                key={helper.name}
                value={`${helper.name} ${helper.description}`}
                onSelect={() => {
                  choose(() => {
                    onInsert(helper);
                  });
                }}
              >
                <span className="flex min-w-0 flex-col gap-0.5">
                  <code className="text-xs font-semibold">{helper.name}</code>
                  <span className="text-xs text-muted-foreground">{helper.description}</span>
                  <code className="truncate text-[11px] text-muted-foreground">
                    {helper.example}
                  </code>
                </span>
              </CommandItem>
            ))}
          </CommandGroup>
        ))
      }
    </CommandMenuButton>
  );
}
