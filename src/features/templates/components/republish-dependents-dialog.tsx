"use client";

import { CheckCircle2, Rocket, XCircle } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { getErrorMessage } from "@/lib/api/errors";
import { useRevalidate } from "@/lib/api/swr";

import { publishTemplate, TEMPLATES_PATH } from "../api/templates";
import type { PartialUsage } from "../api/types";

type Result = { id: string; name: string; ok: boolean; message: string };

type RepublishDependentsDialogProps = { partialKey: string; templates: readonly PartialUsage[] };

/**
 * Publishes the templates that use a partial, so they pin its latest revision. Publishing also
 * releases any other unpublished draft changes of those templates, which the dialog says up front.
 */
export function RepublishDependentsDialog({
  partialKey,
  templates,
}: RepublishDependentsDialogProps) {
  const revalidate = useRevalidate();
  const [open, setOpen] = useState(false);
  const [running, setRunning] = useState(false);
  const [results, setResults] = useState<Result[]>([]);

  async function run() {
    setRunning(true);
    setResults([]);

    for (const template of templates) {
      try {
        const published = await publishTemplate(template.id);
        setResults((current) => [
          ...current,
          {
            id: template.id,
            name: template.key,
            ok: true,
            message: `Revision ${String(published.publishedRevision ?? "")}`,
          },
        ]);
      } catch (error) {
        setResults((current) => [
          ...current,
          { id: template.id, name: template.key, ok: false, message: getErrorMessage(error) },
        ]);
      }
    }

    setRunning(false);
    await revalidate(TEMPLATES_PATH);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!running) {
          setOpen(next);
          setResults([]);
        }
      }}
    >
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" disabled={templates.length === 0}>
          <Rocket data-icon="inline-start" aria-hidden />
          Republish {templates.length} template{templates.length === 1 ? "" : "s"}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Republish templates using {partialKey}?</DialogTitle>
          <DialogDescription>
            Published templates keep the partial revision they were published with. Publishing them
            again pins the current revision of <code>{partialKey}</code>. Any other unpublished
            changes in these templates&apos; drafts are released too.
          </DialogDescription>
        </DialogHeader>
        <ul className="space-y-1.5 text-sm" aria-label="Templates to republish">
          {templates.map((template) => {
            const result = results.find((candidate) => candidate.id === template.id);

            return (
              <li key={template.id} className="flex items-center gap-2">
                {result ? (
                  result.ok ? (
                    <CheckCircle2 className="size-4 text-success" aria-label="Published" />
                  ) : (
                    <XCircle className="size-4 text-destructive" aria-label="Failed" />
                  )
                ) : running ? (
                  <Spinner className="size-4" />
                ) : null}
                <Link href={`/templates/${template.id}`} className="hover:underline">
                  {template.key}
                </Link>
                {result ? (
                  <span className="text-xs text-muted-foreground">{result.message}</span>
                ) : null}
              </li>
            );
          })}
        </ul>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={running}
            onClick={() => {
              setOpen(false);
            }}
          >
            {results.length > 0 ? "Close" : "Cancel"}
          </Button>
          {results.length === 0 ? (
            <Button type="button" disabled={running} onClick={() => void run()}>
              {running ? (
                <Spinner data-icon="inline-start" />
              ) : (
                <Rocket data-icon="inline-start" aria-hidden />
              )}
              Republish
            </Button>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
