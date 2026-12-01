"use client";

import { RotateCcw } from "lucide-react";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { ErrorState } from "@/components/error-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { useTemplateRevision } from "../api/templates";
import type { TemplateRevision } from "../api/types";
import type { DraftContent } from "../lib/draft";
import { DiffView } from "./diff-view";

/** One published revision: its changes against the draft, its source, and restoring it. */
export function TemplateRevisionDetail({
  templateId,
  revisionId,
  draft,
  canRestore,
  onRestore,
}: {
  templateId: string;
  revisionId: string;
  draft: DraftContent;
  canRestore: boolean;
  onRestore: (revision: TemplateRevision) => Promise<void>;
}) {
  const { data: revision, error, mutate } = useTemplateRevision(templateId, revisionId);

  if (error && !revision) {
    return <ErrorState error={error} onRetry={() => void mutate()} />;
  }

  if (!revision) {
    return <Skeleton className="h-64" />;
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium">Revision {revision.revision}</p>
        {canRestore ? (
          <ConfirmDialog
            trigger={
              <Button size="sm" variant="outline">
                <RotateCcw data-icon="inline-start" aria-hidden />
                Restore into draft
              </Button>
            }
            title={`Restore revision ${String(revision.revision)}?`}
            description="The draft's subject, preheader, HTML, text and category are replaced with this revision. Nothing is sent until you publish."
            confirmLabel="Restore"
            onConfirm={() => onRestore(revision)}
          />
        ) : null}
      </div>
      {revision.pinnedPartials.length > 0 ? (
        <p className="text-xs text-muted-foreground">
          Pinned partials:{" "}
          {revision.pinnedPartials
            .map((pinned) => `${pinned.key} r${String(pinned.revision)}`)
            .join(", ")}
        </p>
      ) : null}
      <Tabs defaultValue="diff">
        <TabsList>
          <TabsTrigger value="diff">Changes to draft</TabsTrigger>
          <TabsTrigger value="view">View</TabsTrigger>
        </TabsList>
        <TabsContent value="diff" className="space-y-3">
          <p className="text-xs text-muted-foreground">+ current draft, − this revision</p>
          <DiffView label="Subject" before={revision.subject} after={draft.subject} />
          <DiffView label="Preheader" before={revision.preheader ?? ""} after={draft.preheader} />
          <DiffView label="HTML" before={revision.html} after={draft.html} />
          <DiffView label="Plain text" before={revision.text ?? ""} after={draft.text} />
        </TabsContent>
        <TabsContent value="view" className="space-y-2">
          <p className="text-sm">
            <span className="text-muted-foreground">Subject: </span>
            {revision.subject}
          </p>
          <p className="text-xs text-muted-foreground">HTML source:</p>
          <pre className="max-h-96 overflow-auto rounded-md border bg-muted/30 p-2 text-xs whitespace-pre-wrap">
            {revision.html}
          </pre>
        </TabsContent>
      </Tabs>
    </div>
  );
}
