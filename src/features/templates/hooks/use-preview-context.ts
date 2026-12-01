"use client";

import { useEffect, useRef, useState } from "react";

import { getErrorMessage } from "@/lib/api/errors";
import { useRevalidate } from "@/lib/api/swr";

import {
  savePreviewContext,
  templateVariablesPath,
  usePreviewContext as usePreviewContextQuery,
} from "../api/preview-context";
import type { PreviewContext } from "../api/types";
import {
  previewContextKey,
  previewContextRequest,
  type PreviewInput,
} from "../lib/preview-context";
import { formatPreviewData, parsePreviewData } from "../lib/preview-data";

/** Delay after the last change of the contact or the data before it is stored. */
export const CONTEXT_SAVE_DELAY_MS = 800;

export type ContextSaveState =
  | { kind: "idle" }
  | { kind: "pending" }
  | { kind: "saving" }
  | { kind: "saved" }
  | { kind: "error"; message: string };

type Local = { contactId: string | null; dataText: string; storedKey: string };

function initialLocal(context: PreviewContext, seed: () => Record<string, unknown>): Local {
  const contactId = context.contactId ?? null;
  const stored = { contactId, data: context.data };
  // A context that was never saved starts from sample values for the draft's data paths; they are
  // stored only once the author changes something.
  const neverSaved = !context.updatedAt && Object.keys(context.data).length === 0;
  const data = neverSaved ? seed() : context.data;

  return {
    contactId,
    dataText: formatPreviewData(data),
    storedKey: previewContextKey(neverSaved ? { contactId, data } : stored),
  };
}

function displayedSaveState(state: ContextSaveState, unsaved: boolean): ContextSaveState {
  return unsaved && state.kind !== "error" && state.kind !== "saving" ? { kind: "pending" } : state;
}

/**
 * The template's preview context (a contact and sample data), restored from the server and saved
 * back automatically, debounced, while `canSave`. Saves run in order, so the last edit wins.
 * Invalid data is not saved; the editor shows why.
 */
export function usePreviewContextState(
  templateId: string,
  options: { canSave: boolean; seed: () => Record<string, unknown> },
) {
  const query = usePreviewContextQuery(templateId);
  const revalidate = useRevalidate();
  const [local, setLocal] = useState<Local | null>(null);
  const [saveState, setSaveState] = useState<ContextSaveState>({ kind: "idle" });
  const [retryToken, setRetryToken] = useState(0);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const afterSave = useRef<(saved: PreviewContext) => Promise<unknown>>(() => Promise.resolve());

  useEffect(() => {
    afterSave.current = async (saved: PreviewContext) => {
      await query.mutate(saved, { revalidate: false });
      await revalidate(templateVariablesPath(templateId));
    };
  });

  if (local === null && query.data) {
    setLocal(initialLocal(query.data, options.seed));
  }

  const parsed = parsePreviewData(local?.dataText ?? "");
  const input: PreviewInput | null =
    local && parsed.ok ? { contactId: local.contactId, data: parsed.value } : null;
  const key = input ? previewContextKey(input) : null;
  const unsaved = local !== null && key !== local.storedKey;

  useEffect(() => {
    if (!options.canSave || !unsaved || key === null) {
      return;
    }

    const [contactId, data] = JSON.parse(key) as [string | null, Record<string, unknown>];
    const body = previewContextRequest({ contactId, data });
    const timer = setTimeout(() => {
      setSaveState({ kind: "saving" });
      queue.current = queue.current
        .then(() => savePreviewContext(templateId, body))
        .then(
          async (saved) => {
            setLocal((current) => (current ? { ...current, storedKey: key } : current));
            setSaveState({ kind: "saved" });
            await afterSave.current(saved);
          },
          (error: unknown) => {
            setSaveState({ kind: "error", message: getErrorMessage(error) });
          },
        );
    }, CONTEXT_SAVE_DELAY_MS);

    return () => {
      clearTimeout(timer);
    };
  }, [key, unsaved, options.canSave, templateId, retryToken]);

  return {
    loading: local === null && !query.error,
    error: local === null ? query.error : undefined,
    reload: () => query.mutate(),
    contactId: local?.contactId ?? null,
    dataText: local?.dataText ?? "",
    parsed,
    /** The contact and data to render with; null while loading or while the data is invalid. */
    input,
    saveState: displayedSaveState(saveState, unsaved),
    setContactId: (contactId: string | null) => {
      setLocal((current) => (current ? { ...current, contactId } : current));
    },
    setDataText: (dataText: string) => {
      setLocal((current) => (current ? { ...current, dataText } : current));
    },
    retry: () => {
      setRetryToken((value) => value + 1);
    },
  };
}
