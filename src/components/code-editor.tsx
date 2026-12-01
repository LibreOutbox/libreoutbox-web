"use client";

import { lazy, Suspense } from "react";

import { Skeleton } from "@/components/ui/skeleton";

import type { CodeEditorProps } from "./codemirror/code-editor-types";

export type {
  CodeEditorDiagnostic,
  CodeEditorLanguage,
  CodeEditorProps,
} from "./codemirror/code-editor-types";

/** CodeMirror is large, so it is loaded only when an editor is shown. */
const CodeEditorView = lazy(() =>
  import("./codemirror/code-editor-view").then((module) => ({ default: module.CodeEditorView })),
);

/** Code editor for HTML, JSON, plain text and Handlebars (through extensions), lazy-loaded. */
export function CodeEditor(props: CodeEditorProps) {
  return (
    <Suspense
      fallback={
        <Skeleton
          role="status"
          aria-label={`Loading ${props.label}`}
          style={{ height: props.height ?? "240px" }}
        />
      }
    >
      <CodeEditorView {...props} />
    </Suspense>
  );
}
