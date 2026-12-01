"use client";

import Link from "next/link";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { getErrorMessage } from "@/lib/api/errors";
import { useRevalidate } from "@/lib/api/swr";
import { formatDateTime, humanizeEnum } from "@/lib/format";

import { cancelSequenceRun, useSequenceRun, sequencePath } from "../api/sequences";
import { runStatusLabel, runStatusTone } from "../lib/run-status";

const CANCELLABLE = new Set(["ACTIVE", "WAITING"]);

export function RunDetailSheet({
  runId,
  sequenceId,
  canCancel,
  onClose,
}: {
  runId: string | null;
  sequenceId: string;
  canCancel: boolean;
  onClose: () => void;
}) {
  const { data: run, mutate } = useSequenceRun(runId);
  const revalidate = useRevalidate();

  async function cancel() {
    if (!run) {
      return;
    }

    try {
      await mutate(await cancelSequenceRun(run.id), { revalidate: false });
      await revalidate(sequencePath(sequenceId));
      toast.success("Run cancelled");
    } catch (error) {
      toast.error(getErrorMessage(error));
      throw error;
    }
  }

  return (
    <Sheet
      open={runId !== null}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <SheetContent className="sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>Run</SheetTitle>
          <SheetDescription className="font-mono text-xs">{runId}</SheetDescription>
        </SheetHeader>
        <div className="space-y-4 overflow-y-auto px-4 pb-4 text-sm">
          {!run ? (
            <Skeleton className="h-40" />
          ) : (
            <>
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
                <dt className="text-muted-foreground">Status</dt>
                <dd>
                  <StatusBadge
                    status={run.status}
                    label={runStatusLabel(run.status)}
                    tone={runStatusTone(run.status)}
                  />
                </dd>
                <dt className="text-muted-foreground">Contact</dt>
                <dd>
                  <Link href={`/contacts/${run.contactId}`} className="hover:underline">
                    View contact
                  </Link>
                </dd>
                <dt className="text-muted-foreground">Current step</dt>
                <dd className="font-mono text-xs">{run.currentStep ?? "—"}</dd>
                {run.wakeAt ? (
                  <>
                    <dt className="text-muted-foreground">Wakes at</dt>
                    <dd>{formatDateTime(run.wakeAt)}</dd>
                  </>
                ) : null}
                <dt className="text-muted-foreground">Started</dt>
                <dd>{formatDateTime(run.startedAt)}</dd>
                <dt className="text-muted-foreground">Ended</dt>
                <dd>{formatDateTime(run.endedAt)}</dd>
                {run.exitReason ? (
                  <>
                    <dt className="text-muted-foreground">Exit reason</dt>
                    <dd>{run.exitReason}</dd>
                  </>
                ) : null}
              </dl>
              <div>
                <h3 className="mb-2 font-medium">Steps</h3>
                {run.steps.length === 0 ? (
                  <p className="text-muted-foreground">No steps executed yet.</p>
                ) : (
                  <ol className="relative space-y-3 border-l pl-5">
                    {run.steps.map((step, index) => (
                      <li key={`${step.step}-${String(index)}`} className="relative">
                        <span
                          className="absolute top-1.5 -left-[25px] size-2.5 rounded-full border-2 border-background bg-brand"
                          aria-hidden
                        />
                        <p>
                          <code className="font-mono text-xs">{step.step}</code>{" "}
                          <span className="text-muted-foreground">{humanizeEnum(step.type)}</span> →{" "}
                          {humanizeEnum(step.outcome)}
                        </p>
                        <p className="text-xs text-muted-foreground">{formatDateTime(step.at)}</p>
                        {step.detail ? (
                          <p className="text-xs text-muted-foreground">{step.detail}</p>
                        ) : null}
                      </li>
                    ))}
                  </ol>
                )}
              </div>
              {canCancel && CANCELLABLE.has(run.status) ? (
                <ConfirmDialog
                  trigger={
                    <Button variant="outline" className="text-destructive">
                      Cancel run
                    </Button>
                  }
                  title="Cancel this run?"
                  description="The contact leaves the sequence immediately. Steps already executed are not undone."
                  confirmLabel="Cancel run"
                  destructive
                  onConfirm={cancel}
                />
              ) : null}
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
