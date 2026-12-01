"use client";

import Link from "next/link";

import { CopyButton } from "@/components/copy-button";
import { InfoTip } from "@/components/info-tip";
import { StatusBadge } from "@/components/status-badge";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import type { PartialUsage } from "../api/types";
import { RepublishDependentsDialog } from "./republish-dependents-dialog";

type PartialDetailsPanelProps = {
  partialKey: string;
  name: string;
  onNameChange: (name: string) => void;
  nameError?: string;
  description: string;
  onDescriptionChange: (description: string) => void;
  readOnly: boolean;
  usage: string;
  usedBy: readonly PartialUsage[];
  canRepublish: boolean;
};

/**
 * Name, key and description, how to use the partial, and what uses it (with republishing those
 * templates). The key never changes, so renaming keeps every template that uses it working.
 */
export function PartialDetailsPanel({
  partialKey,
  name,
  onNameChange,
  nameError,
  description,
  onDescriptionChange,
  readOnly,
  usage,
  usedBy,
  canRepublish,
}: PartialDetailsPanelProps) {
  const templates = usedBy.filter((item) => item.kind === "TEMPLATE");

  return (
    <div className="space-y-6">
      <Field data-invalid={nameError ? true : undefined}>
        <FieldLabel htmlFor="partial-name">Name</FieldLabel>
        <Input
          id="partial-name"
          value={name}
          readOnly={readOnly}
          maxLength={100}
          aria-invalid={nameError ? true : undefined}
          aria-describedby={nameError ? "partial-name-error" : undefined}
          onChange={(event) => {
            onNameChange(event.target.value);
          }}
        />
        <FieldError id="partial-name-error" errors={nameError ? [{ message: nameError }] : []} />
      </Field>
      <div className="space-y-1">
        <p className="flex items-center gap-1 text-sm font-medium">
          Key{" "}
          <InfoTip label="About partial keys">
            Templates use the key, which cannot be changed.
          </InfoTip>
        </p>
        <div className="flex items-center gap-2">
          <code className="min-w-0 flex-1 truncate rounded bg-muted px-2 py-1 text-xs">
            {partialKey}
          </code>
          <CopyButton value={partialKey} label="Copy key" size="sm" />
        </div>
      </div>
      <Field>
        <FieldLabel htmlFor="partial-description">Description</FieldLabel>
        <Input
          id="partial-description"
          value={description}
          readOnly={readOnly}
          maxLength={500}
          onChange={(event) => {
            onDescriptionChange(event.target.value);
          }}
        />
      </Field>
      <section className="space-y-2">
        <h2 className="text-sm font-semibold">How to use it</h2>
        <pre className="overflow-x-auto rounded-md bg-muted p-2 text-xs">{usage}</pre>
        <CopyButton value={usage} label="Copy snippet" />
      </section>
      <section className="space-y-2">
        <h2 className="flex items-center gap-1 text-sm font-semibold">
          Used by <InfoTip term="partialPinning" label="How partial changes reach templates" />
        </h2>
        {usedBy.length === 0 ? (
          <p className="text-sm text-muted-foreground">Not used yet.</p>
        ) : (
          <ul className="space-y-1 text-sm">
            {usedBy.map((item) => (
              <li key={`${item.kind}-${item.id}`} className="flex items-center gap-2">
                <StatusBadge
                  status={item.kind}
                  tone="neutral"
                  label={item.kind === "TEMPLATE" ? "Template" : "Partial"}
                />
                <Link
                  href={
                    item.kind === "TEMPLATE"
                      ? `/templates/${item.id}`
                      : `/templates/partials/${item.id}`
                  }
                  className="hover:underline"
                >
                  {item.key}
                </Link>
              </li>
            ))}
          </ul>
        )}
        {templates.length > 0 && canRepublish ? (
          <div className="space-y-1">
            <RepublishDependentsDialog partialKey={partialKey} templates={templates} />
            <p className="text-xs text-muted-foreground">
              Published templates keep their pinned revision until they are published again.
            </p>
          </div>
        ) : null}
      </section>
    </div>
  );
}
