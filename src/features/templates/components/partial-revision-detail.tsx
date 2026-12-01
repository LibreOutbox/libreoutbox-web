"use client";

import { RotateCcw } from "lucide-react";

import { ErrorState } from "@/components/error-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import { usePartialRevision } from "../api/partials";
import { DiffView } from "./diff-view";

/** One partial revision compared with the editor, with "Load into editor". */
export function PartialRevisionDetail({
  partialId,
  revisionId,
  content,
  canRestore,
  onRestore,
}: {
  partialId: string;
  revisionId: string;
  content: string;
  canRestore: boolean;
  onRestore: (content: string) => void;
}) {
  const { data: revision, error, mutate } = usePartialRevision(partialId, revisionId);

  if (error && !revision) {
    return <ErrorState error={error} onRetry={() => void mutate()} />;
  }

  if (!revision) {
    return <Skeleton className="h-48" />;
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium">Revision {revision.revision}</p>
        {canRestore ? (
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              onRestore(revision.content);
            }}
          >
            <RotateCcw data-icon="inline-start" aria-hidden />
            Load into editor
          </Button>
        ) : null}
      </div>
      <p className="text-xs text-muted-foreground">+ editor, − this revision</p>
      <DiffView label="Content" before={revision.content} after={content} />
    </div>
  );
}
