"use client";

import { useEffect, useRef, useState } from "react";

import { isApiError } from "@/lib/api/errors";
import { useWorkspaceId } from "@/lib/api/use-workspace-id";

import { previewTemplate } from "../api/templates";
import type { TemplatePreview } from "../api/types";
import { previewRequest, type PreviewInput } from "../lib/preview-context";
import { toProblems, type TemplateProblem } from "../lib/template-problems";

/** Delay after the last change of the contact or the data before rendering. */
export const PREVIEW_DELAY_MS = 400;

export type PreviewState =
  | { kind: "idle" }
  | { kind: "loading"; previous: TemplatePreview | null }
  | { kind: "ready"; preview: TemplatePreview }
  | { kind: "failed"; problems: TemplateProblem[]; previous: TemplatePreview | null }
  | { kind: "unavailable"; previous: TemplatePreview | null }
  | { kind: "error"; error: unknown; previous: TemplatePreview | null };

/** The last successful render, kept while a newer one loads or fails. */
export function lastGoodPreview(state: PreviewState): TemplatePreview | null {
  if (state.kind === "ready") {
    return state.preview;
  }

  return state.kind === "idle" ? null : state.previous;
}

/**
 * Renders a saved template draft through `POST /templates/{id}/preview` (the server never renders
 * unsaved content, so content edits reach the preview through the autosave). A new `revision` of
 * the draft renders at once; contact and data changes are debounced. Stale requests are aborted,
 * so a slow answer never replaces a newer one, and the last good render stays visible while the
 * data is invalid (`input` is null) or a render fails. The browser never compiles templates.
 */
export function useLivePreview(
  templateId: string | null,
  revision: string,
  input: PreviewInput | null,
) {
  const workspaceId = useWorkspaceId();
  const [state, setState] = useState<PreviewState>({ kind: "idle" });
  const [refreshToken, setRefreshToken] = useState(0);
  const body = input ? JSON.stringify(previewRequest(input)) : null;
  const lastBody = useRef<string | null>(null);

  useEffect(() => {
    if (body === null || !templateId || !workspaceId) {
      return;
    }

    const controller = new AbortController();
    // Only contact or data edits wait; a saved draft (itself debounced) renders right away.
    const delay = lastBody.current !== null && lastBody.current !== body ? PREVIEW_DELAY_MS : 0;
    lastBody.current = body;
    const timer = setTimeout(() => {
      setState((current) => ({ kind: "loading", previous: lastGoodPreview(current) }));
      previewTemplate(
        templateId,
        JSON.parse(body) as ReturnType<typeof previewRequest>,
        controller.signal,
      )
        .then((preview) => {
          setState({ kind: "ready", preview });
        })
        .catch((error: unknown) => {
          if (controller.signal.aborted) {
            return;
          }

          setState((current) => {
            const previous = lastGoodPreview(current);

            if (isApiError(error, "VALIDATION_FAILED")) {
              return { kind: "failed", problems: toProblems(error.fieldErrors), previous };
            }

            if (isApiError(error, "SERVICE_UNAVAILABLE")) {
              return { kind: "unavailable", previous };
            }

            return { kind: "error", error, previous };
          });
        });
    }, delay);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [templateId, revision, body, workspaceId, refreshToken]);

  return {
    state,
    refresh: () => {
      setRefreshToken((value) => value + 1);
    },
  };
}
