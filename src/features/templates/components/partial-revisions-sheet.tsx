"use client";

import { useState } from "react";

import { ListPagination } from "@/components/data-table/list-pagination";
import { ErrorState } from "@/components/error-state";
import { InfoTip } from "@/components/info-tip";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDateTime } from "@/lib/format";

import { usePartialRevisions } from "../api/partials";
import { PartialRevisionDetail } from "./partial-revision-detail";

type PartialRevisionsSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  partialId: string;
  partialName: string;
  currentRevision: number;
  content: string;
  canRestore: boolean;
  onRestore: (content: string) => void;
};

/** The partial's revisions, page by page, compared with the editor. */
export function PartialRevisionsSheet({
  open,
  onOpenChange,
  partialId,
  partialName,
  currentRevision,
  content,
  canRestore,
  onRestore,
}: PartialRevisionsSheetProps) {
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const { data, error, isLoading, mutate } = usePartialRevisions(open ? partialId : null, page);
  const revisions = data?.items ?? [];

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-2xl">
        <SheetHeader>
          <SheetTitle>Revisions of {partialName}</SheetTitle>
          <SheetDescription className="flex items-center gap-1">
            Every save is a new revision.
            <InfoTip term="partialRevisions" label="About partial revisions" />
          </SheetDescription>
        </SheetHeader>
        <div className="space-y-4 px-4 pb-6">
          {error ? <ErrorState error={error} onRetry={() => void mutate()} /> : null}
          {isLoading ? <Skeleton className="h-24" /> : null}
          {revisions.length > 0 ? (
            <div>
              <ol className="divide-y rounded-md border" aria-label="Revisions">
                {revisions.map((revision) => (
                  <li key={revision.id}>
                    <button
                      type="button"
                      className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-muted aria-[current=true]:bg-muted"
                      aria-current={selected === revision.id}
                      onClick={() => {
                        setSelected(revision.id);
                      }}
                    >
                      <span className="flex items-center gap-2 font-medium">
                        Revision {revision.revision}
                        {revision.revision === currentRevision ? (
                          <Badge variant="secondary">Current</Badge>
                        ) : null}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {formatDateTime(revision.createdAt)}
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
              <ListPagination
                meta={data?.page}
                itemCount={revisions.length}
                onPageChange={setPage}
                label="Revision pages"
              />
            </div>
          ) : null}
          {selected ? (
            <PartialRevisionDetail
              key={selected}
              partialId={partialId}
              revisionId={selected}
              content={content}
              canRestore={canRestore}
              onRestore={(restored) => {
                onRestore(restored);
                onOpenChange(false);
              }}
            />
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}
