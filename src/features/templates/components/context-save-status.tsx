import { AlertTriangle, Check, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";

import type { ContextSaveState } from "../hooks/use-preview-context";

type ContextSaveStatusProps = { state: ContextSaveState; onRetry: () => void };

/** A subtle "Saved" next to the preview data heading; announced politely to screen readers. */
export function ContextSaveStatus({ state, onRetry }: ContextSaveStatusProps) {
  if (state.kind === "idle") {
    return null;
  }

  if (state.kind === "error") {
    return (
      <span role="status" className="inline-flex items-center gap-1 text-xs text-destructive">
        <AlertTriangle className="size-3.5" aria-hidden />
        <span title={state.message}>Not saved</span>
        <Button
          type="button"
          variant="link"
          size="sm"
          className="h-auto p-0 text-xs"
          onClick={onRetry}
        >
          Retry
        </Button>
      </span>
    );
  }

  const saved = state.kind === "saved";

  return (
    <span role="status" className="inline-flex items-center gap-1 text-xs text-muted-foreground">
      {saved ? (
        <Check className="size-3.5" aria-hidden />
      ) : (
        <Loader2 className="size-3.5 animate-spin" aria-hidden />
      )}
      {saved ? "Saved" : "Saving…"}
    </span>
  );
}
