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

import { useTemplateRevisions } from "../api/templates";
import type { TemplateRevision } from "../api/types";
import type { DraftContent } from "../lib/draft";
import { TemplateRevisionDetail } from "./template-revision-detail";

type TemplateRevisionsSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  templateId: string;
  publishedRevision: number | null | undefined;
  draft: DraftContent;
  canRestore: boolean;
  onRestore: (revision: TemplateRevision) => Promise<void>;
};

/** Published revisions, page by page: compare with the draft, view the source, restore one. */
export function TemplateRevisionsSheet({
  open,
  onOpenChange,
  templateId,
  publishedRevision,
  draft,
  canRestore,
  onRestore,
}: TemplateRevisionsSheetProps) {
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const { data, error, isLoading, mutate } = useTemplateRevisions(open ? templateId : null, page);
  const revisions = data?.items ?? [];

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-2xl">
        <SheetHeader>
          <SheetTitle>Revision history</SheetTitle>
          <SheetDescription className="flex items-center gap-1">
            Published revisions never change.
            <InfoTip term="templateRevisions" label="About revisions" />
          </SheetDescription>
        </SheetHeader>
        <div className="space-y-4 px-4 pb-6">
          {error ? <ErrorState error={error} onRetry={() => void mutate()} /> : null}
          {isLoading ? <Skeleton className="h-24" /> : null}
          {!isLoading && !error && revisions.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Not published yet. Publish to create the first revision.
            </p>
          ) : null}
          {revisions.length > 0 ? (
            <div>
              <ol className="divide-y rounded-md border" aria-label="Revisions">
                {revisions.map((revision) => (
                  <li key={revision.id}>
                    <button
                      type="button"
                      className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-muted aria-[current=true]:bg-muted"
                      aria-current={selected === revision.id}
                      onClick={() => {
                        setSelected(revision.id);
                      }}
                    >
                      <span className="flex items-center gap-2">
                        <span className="font-medium">Revision {revision.revision}</span>
                        {revision.revision === publishedRevision ? (
                          <Badge variant="secondary">Live</Badge>
                        ) : null}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {formatDateTime(revision.publishedAt)}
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
            <TemplateRevisionDetail
              key={selected}
              templateId={templateId}
              revisionId={selected}
              draft={draft}
              canRestore={canRestore}
              onRestore={async (revision) => {
                await onRestore(revision);
                onOpenChange(false);
              }}
            />
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}
