"use client";

import { html } from "@codemirror/lang-html";
import { json } from "@codemirror/lang-json";
import { setDiagnostics, type Diagnostic } from "@codemirror/lint";
import { Annotation, Compartment, EditorState, type Extension } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { getDefaultExtensions } from "@uiw/react-codemirror";
import { useTheme } from "next-themes";
import { useEffect, useRef } from "react";

import { EditorValueSync, minimalChange, offsetOf } from "@/lib/code-editor/value-sync";

import type {
  CodeEditorDiagnostic,
  CodeEditorLanguage,
  CodeEditorProps,
} from "./code-editor-types";

/** Marks transactions that apply an external value, so they are not reported as user edits. */
const EXTERNAL = Annotation.define<boolean>();

function languageExtension(language: CodeEditorLanguage): Extension {
  switch (language) {
    case "html":
      // Email HTML has long lines (inline styles, URLs); wrapping keeps them readable in a narrow pane.
      return [html(), EditorView.lineWrapping];
    case "json":
      return json();
    case "text":
      return EditorView.lineWrapping;
  }
}

function baseExtensions(theme: "light" | "dark", readOnly: boolean, placeholder: string) {
  return getDefaultExtensions({
    theme,
    readOnly,
    editable: !readOnly,
    placeholder,
    basicSetup: { foldGutter: false, highlightActiveLine: !readOnly },
  });
}

function toDiagnostics(text: string, diagnostics: readonly CodeEditorDiagnostic[]): Diagnostic[] {
  return diagnostics.map((diagnostic) => {
    const from = offsetOf(text, diagnostic.line, diagnostic.column);

    return {
      from,
      to: Math.min(from + 1, text.length),
      severity: diagnostic.severity ?? "error",
      message: diagnostic.message,
    };
  });
}

/**
 * CodeMirror 6 editor that owns its document (see `EditorValueSync` for why it is not a plain
 * controlled component). Extensions live in compartments and are reconfigured only when the
 * corresponding prop changes, never on every render.
 */
export function CodeEditorView({
  value,
  onChange,
  language,
  label,
  height = "240px",
  readOnly = false,
  invalid,
  describedBy,
  placeholder = "",
  extensions,
  diagnostics,
  onReady,
}: CodeEditorProps) {
  const { resolvedTheme } = useTheme();
  const theme: "light" | "dark" = resolvedTheme === "dark" ? "dark" : "light";
  const containerRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const syncRef = useRef(new EditorValueSync());
  const onChangeRef = useRef(onChange);
  const onReadyRef = useRef(onReady);
  const compartments = useRef({
    base: new Compartment(),
    language: new Compartment(),
    extra: new Compartment(),
    attributes: new Compartment(),
  });
  const initial = useRef({ value, language, theme, readOnly, placeholder, extensions, label });

  useEffect(() => {
    onChangeRef.current = onChange;
    onReadyRef.current = onReady;
  });

  useEffect(() => {
    const parent = containerRef.current;

    if (!parent) {
      return;
    }

    const start = initial.current;
    const { base, language: languageCompartment, extra, attributes } = compartments.current;
    const view = new EditorView({
      parent,
      state: EditorState.create({
        doc: start.value,
        extensions: [
          base.of(baseExtensions(start.theme, start.readOnly, start.placeholder)),
          languageCompartment.of(languageExtension(start.language)),
          extra.of(start.extensions ?? []),
          attributes.of(EditorView.contentAttributes.of({ "aria-label": start.label })),
          EditorView.updateListener.of((update) => {
            if (update.docChanged && update.transactions.some((tr) => !tr.annotation(EXTERNAL))) {
              const text = update.state.doc.toString();
              syncRef.current.recordEmitted(text);
              onChangeRef.current(text);
            }
          }),
        ],
      }),
    });

    viewRef.current = view;
    onReadyRef.current?.(view);

    return () => {
      onReadyRef.current?.(null);
      view.destroy();
      viewRef.current = null;
    };
  }, []);

  useEffect(() => {
    const view = viewRef.current;

    if (!view) {
      return;
    }

    const current = view.state.doc.toString();

    if (syncRef.current.shouldApply(value, current)) {
      view.dispatch({ changes: minimalChange(current, value), annotations: EXTERNAL.of(true) });
    }
  }, [value]);

  useEffect(() => {
    viewRef.current?.dispatch({
      effects: compartments.current.base.reconfigure(baseExtensions(theme, readOnly, placeholder)),
    });
  }, [theme, readOnly, placeholder]);

  useEffect(() => {
    viewRef.current?.dispatch({
      effects: compartments.current.language.reconfigure(languageExtension(language)),
    });
  }, [language]);

  useEffect(() => {
    viewRef.current?.dispatch({
      effects: compartments.current.extra.reconfigure(extensions ?? []),
    });
  }, [extensions]);

  useEffect(() => {
    const view = viewRef.current;

    if (!view) {
      return;
    }

    const attributes: Record<string, string> = { "aria-label": label };

    if (invalid) {
      attributes["aria-invalid"] = "true";
    }

    if (describedBy) {
      attributes["aria-describedby"] = describedBy;
    }

    view.dispatch({
      effects: compartments.current.attributes.reconfigure(
        EditorView.contentAttributes.of(attributes),
      ),
    });
  }, [label, invalid, describedBy]);

  useEffect(() => {
    const view = viewRef.current;

    if (!view) {
      return;
    }

    view.dispatch(
      setDiagnostics(view.state, toDiagnostics(view.state.doc.toString(), diagnostics ?? [])),
    );
  }, [diagnostics]);

  return (
    <div
      ref={containerRef}
      style={{ height }}
      className="overflow-hidden rounded-md border text-sm data-[invalid=true]:border-destructive [&_.cm-editor]:h-full [&_.cm-scroller]:overflow-auto"
      data-invalid={invalid ? "true" : undefined}
    />
  );
}
