"use client";

import type { EditorView } from "@codemirror/view";
import { useEffect, useRef } from "react";

import { applyInsertion, toSingleLine, type Insertion } from "../lib/snippets";

/**
 * Inserts toolbar snippets into the editor the author is working in: a CodeMirror editor (as one
 * undoable change) or a single-line input. The selection is passed to the snippet builder (to be
 * wrapped), and afterwards the snippet's placeholder is selected and the editor focused.
 */
export function useEditorInsertion<Target extends string>(
  onInputChange: (target: Target, value: string) => void,
) {
  const views = useRef(new Map<Target, EditorView>());
  const inputs = useRef(new Map<Target, HTMLInputElement>());
  const onInputChangeRef = useRef(onInputChange);

  useEffect(() => {
    onInputChangeRef.current = onInputChange;
  });

  function insertIntoView(view: EditorView, build: (selection: string) => Insertion) {
    const { from, to } = view.state.selection.main;
    const insertion = build(view.state.sliceDoc(from, to));
    view.dispatch({
      changes: { from, to, insert: insertion.text },
      selection: { anchor: from + insertion.selectFrom, head: from + insertion.selectTo },
      scrollIntoView: true,
      userEvent: "input.paste",
    });
    view.focus();
  }

  function insertIntoInput(
    target: Target,
    input: HTMLInputElement,
    build: (selection: string) => Insertion,
  ) {
    const from = input.selectionStart ?? input.value.length;
    const to = input.selectionEnd ?? from;
    const insertion = toSingleLine(build(input.value.slice(from, to)));
    const result = applyInsertion(input.value, from, to, insertion);
    onInputChangeRef.current(target, result.value);
    requestAnimationFrame(() => {
      input.focus();
      input.setSelectionRange(result.selectionStart, result.selectionEnd);
    });
  }

  return {
    /** Pass as the CodeEditor's `onReady`. */
    viewRef: (target: Target) => (view: EditorView | null) => {
      if (view) {
        views.current.set(target, view);
      } else {
        views.current.delete(target);
      }
    },
    /** Pass as an input's `ref`. */
    inputRef: (target: Target) => (input: HTMLInputElement | null) => {
      if (input) {
        inputs.current.set(target, input);
      } else {
        inputs.current.delete(target);
      }
    },
    /** Inserts into the target; returns false when it is not mounted. */
    insert: (target: Target, build: (selection: string) => Insertion): boolean => {
      const view = views.current.get(target);

      if (view) {
        insertIntoView(view, build);

        return true;
      }

      const input = inputs.current.get(target);

      if (input) {
        insertIntoInput(target, input, build);

        return true;
      }

      return false;
    },
  };
}
