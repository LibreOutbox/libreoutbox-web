"use client";

import { Rocket } from "lucide-react";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { isNullish } from "@/lib/nullish";

import type { Template } from "../api/types";

type PublishTemplateDialogProps = {
  template: Template;
  disabled?: boolean;
  disabledReason?: string;
  onPublish: () => Promise<unknown>;
};

/** Publishing releases the draft to every send; the confirmation says what changes. */
export function PublishTemplateDialog({
  template,
  disabled,
  disabledReason,
  onPublish,
}: PublishTemplateDialogProps) {
  const next = (template.publishedRevision ?? 0) + 1;
  const partials = template.partials ?? [];

  return (
    <ConfirmDialog
      trigger={
        <Button type="button" disabled={disabled} title={disabled ? disabledReason : undefined}>
          <Rocket data-icon="inline-start" aria-hidden />
          Publish
        </Button>
      }
      title={`Publish revision ${String(next)}?`}
      description={
        isNullish(template.publishedRevision)
          ? "The template becomes available for sending through the API, sequences and campaigns."
          : `Revision ${String(next)} replaces revision ${String(template.publishedRevision)} for every new email. Emails already queued keep the revision they were created with.`
      }
      confirmLabel="Publish"
      onConfirm={onPublish}
    >
      {partials.length > 0 ? (
        <p className="text-sm text-muted-foreground">
          The current revisions of {partials.length === 1 ? "the partial" : "the partials"}{" "}
          {partials.map((name, index) => (
            <span key={name}>
              {index > 0 ? ", " : ""}
              <code>{name}</code>
            </span>
          ))}{" "}
          are pinned: later partial edits reach this template only when you publish it again.
        </p>
      ) : null}
    </ConfirmDialog>
  );
}
