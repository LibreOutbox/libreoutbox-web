import type { Extension } from "@codemirror/state";
import type { EditorView } from "@codemirror/view";

export type CodeEditorLanguage = "html" | "json" | "text";

/** A problem to underline in the editor (1-based positions). */
export type CodeEditorDiagnostic = {
  line: number;
  column: number;
  message: string;
  severity?: "error" | "warning";
};

export type CodeEditorProps = {
  value: string;
  onChange: (value: string) => void;
  language: CodeEditorLanguage;
  /** Accessible name for the editor's text area. */
  label: string;
  height?: string;
  readOnly?: boolean;
  invalid?: boolean;
  describedBy?: string;
  placeholder?: string;
  /** Extra extensions (autocomplete, highlighting). Keep the array stable between renders. */
  extensions?: readonly Extension[];
  diagnostics?: readonly CodeEditorDiagnostic[];
  /** Receives the editor view, for example to insert text at the cursor. */
  onReady?: (view: EditorView | null) => void;
};
