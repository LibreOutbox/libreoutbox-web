"use client";

import { useEffect, useRef, useState } from "react";

import { isApiError } from "@/lib/api/errors";

import { updateTemplate } from "../api/templates";
import type { Template } from "../api/types";
import { draftChanges, isSameDraft, toDraftContent, type DraftContent } from "../lib/draft";
import { toProblems, type TemplateProblem } from "../lib/template-problems";

/** Delay after the last keystroke before the draft is validated, saved and previewed. */
export const AUTOSAVE_DELAY_MS = 300;

export type SaveState =
  | { kind: "saved" }
  | { kind: "pending" }
  | { kind: "saving" }
  | { kind: "invalid"; problems: TemplateProblem[] }
  | { kind: "unavailable" }
  | { kind: "conflict" }
  | { kind: "error"; error: unknown };

/**
 * Draft editing with autosave. Drafts are never used for sending (only published revisions are),
 * so saving every pause is safe and gives the server-side validation and the live preview the
 * latest content. Saves run one at a time; edits made meanwhile are saved right after.
 */
export function useTemplateDraft(
  template: Template,
  options: { enabled: boolean; onSaved: (template: Template) => void },
) {
  const [saved, setSaved] = useState(template);
  const [draft, setDraft] = useState<DraftContent>(() => toDraftContent(template));
  const [state, setState] = useState<SaveState>({ kind: "saved" });
  const inFlight = useRef(false);
  const latestDraft = useRef(draft);
  const latestSaved = useRef(saved);
  const onSavedRef = useRef(options.onSaved);
  const [retryToken, setRetryToken] = useState(0);

  useEffect(() => {
    latestDraft.current = draft;
    latestSaved.current = saved;
    onSavedRef.current = options.onSaved;
  });

  const dirty = !isSameDraft(toDraftContent(saved), draft);

  async function save() {
    if (inFlight.current) {
      return;
    }

    const content = latestDraft.current;
    const changes = draftChanges(toDraftContent(latestSaved.current), content);

    if (Object.keys(changes).length === 0) {
      setState({ kind: "saved" });

      return;
    }

    inFlight.current = true;
    setState({ kind: "saving" });

    try {
      const result = await updateTemplate(latestSaved.current.id, changes);
      latestSaved.current = result;
      setSaved(result);
      onSavedRef.current(result);
      if (isSameDraft(toDraftContent(result), latestDraft.current)) {
        setState({ kind: "saved" });
      } else {
        // Edits typed while saving: save them too (the debounce effect skipped them meanwhile).
        setState({ kind: "pending" });
        setRetryToken((value) => value + 1);
      }
    } catch (error) {
      if (isApiError(error, "VALIDATION_FAILED")) {
        setState({ kind: "invalid", problems: toProblems(error.fieldErrors) });
      } else if (isApiError(error, "SERVICE_UNAVAILABLE")) {
        setState({ kind: "unavailable" });
      } else if (isApiError(error, "CONFLICT")) {
        setState({ kind: "conflict" });
      } else {
        setState({ kind: "error", error });
      }
    } finally {
      inFlight.current = false;
    }
  }

  useEffect(() => {
    if (!options.enabled || !dirty) {
      return;
    }

    const timer = setTimeout(() => {
      void save();
    }, AUTOSAVE_DELAY_MS);

    return () => {
      clearTimeout(timer);
    };
  }, [draft, dirty, options.enabled, retryToken]);

  useEffect(() => {
    if (!dirty) {
      return;
    }

    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
    }

    window.addEventListener("beforeunload", warn);

    return () => {
      window.removeEventListener("beforeunload", warn);
    };
  }, [dirty]);

  function update(changes: Partial<DraftContent>) {
    const next = { ...latestDraft.current, ...changes };
    const unchanged = isSameDraft(toDraftContent(latestSaved.current), next);
    latestDraft.current = next;
    setDraft(next);
    // Typing back the saved text leaves nothing to save: show the draft as saved again.
    setState((current) =>
      current.kind === "saving" ? current : unchanged ? { kind: "saved" } : { kind: "pending" },
    );
  }

  /** Replaces the local draft with a server version (after a conflict or a revision restore). */
  function reset(next: Template) {
    latestSaved.current = next;
    setSaved(next);
    setDraft(toDraftContent(next));
    setState({ kind: "saved" });
  }

  return {
    saved,
    draft,
    dirty,
    state,
    update,
    reset,
    retry: () => {
      setRetryToken((value) => value + 1);
    },
    /** Saves immediately (Ctrl/Cmd+S, before publishing). */
    saveNow: save,
  };
}
