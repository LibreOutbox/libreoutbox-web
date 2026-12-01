"use client";

import { ArrowLeft, LayoutGrid, ListChecks, Pause, Play, Rocket, Save } from "lucide-react";
import Link from "next/link";

import { ConfirmDialog } from "@/components/confirm-dialog";

import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { isNullish } from "@/lib/nullish";

import type { Sequence } from "../api/sequences";
import { SequenceVersionsSheet } from "./sequence-versions-sheet";

type BuilderToolbarProps = {
  sequence: Sequence;
  name: string;
  dirty: boolean;
  errorCount: number;
  busy: "save" | "validate" | "publish" | "pause" | "resume" | null;
  canWrite: boolean;
  canPublish: boolean;
  /** Omitted where there is no canvas to arrange (the phone step list). */
  onAutoLayout?: () => void;
  onValidate: () => void;
  onSave: () => void;
  onPublish: () => void;
  onPause: () => void;
  onResume: () => void;
};

function BusyIcon({ active, icon: Icon }: { active: boolean; icon: typeof Save }) {
  return active ? (
    <Spinner data-icon="inline-start" />
  ) : (
    <Icon data-icon="inline-start" aria-hidden />
  );
}

export function BuilderToolbar(props: BuilderToolbarProps) {
  const { sequence, name, dirty, errorCount, busy, canWrite, canPublish } = props;
  const upToDate = !isNullish(sequence.publishedVersion) && !sequence.hasUnpublishedChanges;

  return (
    <div className="flex flex-wrap items-center gap-2 border-b pb-3">
      <Button asChild variant="ghost" size="icon-sm" aria-label="Back to sequences">
        <Link href="/sequences">
          <ArrowLeft aria-hidden />
        </Link>
      </Button>
      <h1 className="truncate text-lg font-semibold">{name || sequence.name}</h1>
      <StatusBadge status={sequence.status} />
      <span className="text-xs text-muted-foreground">
        {isNullish(sequence.publishedVersion)
          ? "never published"
          : `live v${String(sequence.publishedVersion)}`}
        {dirty
          ? " · unsaved changes"
          : sequence.hasUnpublishedChanges && !isNullish(sequence.publishedVersion)
            ? " · draft differs from live"
            : ""}
      </span>
      <div className="ml-auto flex flex-wrap items-center gap-1.5">
        <Button asChild variant="ghost" size="sm">
          <Link href={`/sequences/${sequence.id}/runs`}>Runs</Link>
        </Button>
        <SequenceVersionsSheet
          sequenceId={sequence.id}
          publishedVersion={sequence.publishedVersion}
        />
        {canWrite && props.onAutoLayout ? (
          <Button variant="outline" size="sm" onClick={props.onAutoLayout}>
            <LayoutGrid data-icon="inline-start" aria-hidden />
            Auto layout
          </Button>
        ) : null}
        <Button variant="outline" size="sm" onClick={props.onValidate} disabled={busy !== null}>
          <BusyIcon active={busy === "validate"} icon={ListChecks} />
          Validate
        </Button>
        {canWrite ? (
          <Button
            variant="outline"
            size="sm"
            onClick={props.onSave}
            disabled={!dirty || busy !== null}
          >
            <BusyIcon active={busy === "save"} icon={Save} />
            Save draft
          </Button>
        ) : null}
        {canPublish && sequence.status === "ACTIVE" ? (
          <Button variant="outline" size="sm" onClick={props.onPause} disabled={busy !== null}>
            <BusyIcon active={busy === "pause"} icon={Pause} />
            Pause
          </Button>
        ) : null}
        {canPublish && sequence.status === "PAUSED" ? (
          <Button variant="outline" size="sm" onClick={props.onResume} disabled={busy !== null}>
            <BusyIcon active={busy === "resume"} icon={Play} />
            Resume
          </Button>
        ) : null}
        {canPublish ? (
          <ConfirmDialog
            trigger={
              <Button
                size="sm"
                disabled={busy !== null || dirty || errorCount > 0 || upToDate}
                title={
                  dirty
                    ? "Save the draft before publishing"
                    : errorCount > 0
                      ? "Fix the problems before publishing"
                      : upToDate
                        ? "The live version already matches the draft"
                        : undefined
                }
              >
                <BusyIcon active={busy === "publish"} icon={Rocket} />
                Publish
              </Button>
            }
            title={`Publish version ${String((sequence.publishedVersion ?? 0) + 1)}?`}
            description="New runs use this version right away. Runs in progress keep their version."
            confirmLabel="Publish"
            onConfirm={async () => {
              props.onPublish();
              await Promise.resolve();
            }}
          />
        ) : null}
      </div>
    </div>
  );
}
