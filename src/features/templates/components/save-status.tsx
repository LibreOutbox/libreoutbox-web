import { AlertTriangle, Check, CloudOff, Loader2 } from "lucide-react";

import type { SaveState } from "../hooks/use-template-draft";

/** Autosave status next to the template title; announced politely to screen readers. */
export function SaveStatus({ state }: { state: SaveState }) {
  const content = (() => {
    switch (state.kind) {
      case "saved":
        return { icon: Check, text: "Draft saved", className: "text-muted-foreground" };
      case "pending":
      case "saving":
        return {
          icon: Loader2,
          text: "Saving draft…",
          className: "text-muted-foreground",
          spin: true,
        };
      case "invalid":
        return {
          icon: AlertTriangle,
          text: `Not saved: ${String(state.problems.length)} problem${state.problems.length === 1 ? "" : "s"}`,
          className: "text-destructive",
        };
      case "unavailable":
        return {
          icon: CloudOff,
          text: "Renderer unavailable, not saved",
          className: "text-warning-foreground dark:text-warning",
        };
      case "conflict":
        return { icon: AlertTriangle, text: "Changed elsewhere", className: "text-destructive" };
      case "error":
        return { icon: CloudOff, text: "Not saved", className: "text-destructive" };
    }
  })();
  const Icon = content.icon;

  return (
    <span
      role="status"
      aria-live="polite"
      className={`inline-flex items-center gap-1 text-xs font-normal ${content.className}`}
    >
      <Icon className={`size-3.5 ${content.spin ? "animate-spin" : ""}`} aria-hidden />
      {content.text}
    </span>
  );
}
