"use client";

import { CopyButton } from "@/components/copy-button";
import { InfoTip } from "@/components/info-tip";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

import type { Template } from "../api/types";
import type { DraftContent } from "../lib/draft";

type TemplateSettingsSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  template: Template;
  draft: DraftContent;
  onChange: (changes: Partial<DraftContent>) => void;
  readOnly: boolean;
  nameError?: string;
};

/** Name, category and key of the template, with what the renderer detected. Saved with the draft. */
export function TemplateSettingsSheet({
  open,
  onOpenChange,
  template,
  draft,
  onChange,
  readOnly,
  nameError,
}: TemplateSettingsSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Template settings</SheetTitle>
          <SheetDescription>Changes are saved with the draft.</SheetDescription>
        </SheetHeader>
        <div className="space-y-5 px-4 pb-6">
          <Field data-invalid={nameError ? true : undefined}>
            <FieldLabel htmlFor="template-name">Name</FieldLabel>
            <Input
              id="template-name"
              value={draft.name}
              readOnly={readOnly}
              maxLength={100}
              aria-invalid={nameError ? true : undefined}
              onChange={(event) => {
                onChange({ name: event.target.value });
              }}
            />
            <FieldError errors={nameError ? [{ message: nameError }] : []} />
          </Field>
          <Field>
            <div className="flex items-center gap-1">
              <FieldLabel htmlFor="template-category">Category</FieldLabel>
              <InfoTip term="templateCategory" label="About categories" />
            </div>
            <NativeSelect
              id="template-category"
              value={draft.category}
              disabled={readOnly}
              onChange={(event) => {
                onChange({
                  category: event.target.value === "MARKETING" ? "MARKETING" : "TRANSACTIONAL",
                });
              }}
            >
              <NativeSelectOption value="TRANSACTIONAL">Transactional</NativeSelectOption>
              <NativeSelectOption value="MARKETING">Marketing</NativeSelectOption>
            </NativeSelect>
            {draft.category === "MARKETING" ? (
              <FieldDescription>
                Marketing templates must link to <code>{"{{unsubscribeUrl}}"}</code>, directly or in
                a partial.
              </FieldDescription>
            ) : null}
          </Field>
          <div className="space-y-1">
            <p className="text-sm font-medium">Key</p>
            <div className="flex items-center gap-2">
              <code className="min-w-0 flex-1 truncate rounded bg-muted px-2 py-1 text-xs">
                {template.key}
              </code>
              <CopyButton value={template.key} label="Copy key" size="sm" />
            </div>
          </div>
          <div className="space-y-1 text-sm">
            <p className="flex items-center gap-1 font-medium">
              Detected variables <InfoTip term="variables" label="About detected variables" />
            </p>
            {template.variables && template.variables.length > 0 ? (
              <ul className="flex flex-wrap gap-1">
                {template.variables.map((variable) => (
                  <li key={variable}>
                    <code className="rounded bg-muted px-1.5 py-0.5 text-xs">{variable}</code>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground">None detected yet.</p>
            )}
            {template.partials && template.partials.length > 0 ? (
              <p className="text-muted-foreground">Uses partials: {template.partials.join(", ")}</p>
            ) : null}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
