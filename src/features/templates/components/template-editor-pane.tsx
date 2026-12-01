"use client";

import type { Extension } from "@codemirror/state";
import type { EditorView } from "@codemirror/view";
import type { ReactNode } from "react";

import { CodeEditor } from "@/components/code-editor";
import { InfoTip } from "@/components/info-tip";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import type { DraftContent } from "../lib/draft";
import {
  countByPart,
  diagnosticsFor,
  PART_LABELS,
  type TemplatePart,
  type TemplateProblem,
} from "../lib/template-problems";
import { ProblemCount } from "./problem-count";

export type EditorTab = "subject" | "html" | "text";

type TemplateEditorPaneProps = {
  tab: EditorTab;
  onTabChange: (tab: EditorTab) => void;
  draft: DraftContent;
  onChange: (changes: Partial<DraftContent>) => void;
  problems: readonly TemplateProblem[];
  readOnly: boolean;
  extensions: readonly Extension[];
  viewRef: (part: "html" | "text") => (view: EditorView | null) => void;
  inputRef: (part: "subject" | "preheader") => (input: HTMLInputElement | null) => void;
  onInputFocus: (part: "subject" | "preheader") => void;
  /** Problem lists shown under the editor. */
  footer?: ReactNode;
};

function fieldError(problems: readonly TemplateProblem[], field: TemplatePart) {
  const problem = problems.find((candidate) => candidate.field === field);

  return problem ? { message: problem.message } : undefined;
}

/**
 * The template's parts: subject and preheader, the HTML body and the optional plain-text body.
 * Problem counts on the tabs and inline diagnostics come from the last save.
 */
export function TemplateEditorPane({
  tab,
  onTabChange,
  draft,
  onChange,
  problems,
  readOnly,
  extensions,
  viewRef,
  inputRef,
  onInputFocus,
  footer,
}: TemplateEditorPaneProps) {
  const counts = countByPart(problems);
  const subjectError = fieldError(problems, "subject");
  const preheaderError = fieldError(problems, "preheader");

  return (
    <Tabs
      value={tab}
      onValueChange={(value) => {
        onTabChange(value as EditorTab);
      }}
      className="flex min-h-0 flex-1 flex-col gap-2"
    >
      <TabsList>
        <TabsTrigger value="subject">
          Subject
          {counts.subject + counts.preheader > 0 ? (
            <ProblemCount count={counts.subject + counts.preheader} />
          ) : null}
        </TabsTrigger>
        <TabsTrigger value="html">
          HTML{counts.html > 0 ? <ProblemCount count={counts.html} /> : null}
        </TabsTrigger>
        <TabsTrigger value="text">
          Text{counts.text > 0 ? <ProblemCount count={counts.text} /> : null}
        </TabsTrigger>
      </TabsList>
      <TabsContent
        value="subject"
        forceMount
        className="space-y-4 pt-1 data-[state=inactive]:hidden"
      >
        <Field data-invalid={subjectError ? true : undefined}>
          <FieldLabel htmlFor="template-subject">{PART_LABELS.subject}</FieldLabel>
          <Input
            id="template-subject"
            ref={inputRef("subject")}
            value={draft.subject}
            readOnly={readOnly}
            aria-invalid={subjectError ? true : undefined}
            className="font-mono"
            onFocus={() => {
              onInputFocus("subject");
            }}
            onChange={(event) => {
              onChange({ subject: event.target.value });
            }}
          />
          <FieldError errors={[subjectError]} />
        </Field>
        <Field data-invalid={preheaderError ? true : undefined}>
          <div className="flex items-center gap-1">
            <FieldLabel htmlFor="template-preheader">{PART_LABELS.preheader}</FieldLabel>
            <InfoTip term="preheader" label="About the preheader" />
          </div>
          <Input
            id="template-preheader"
            ref={inputRef("preheader")}
            value={draft.preheader}
            readOnly={readOnly}
            aria-invalid={preheaderError ? true : undefined}
            className="font-mono"
            onFocus={() => {
              onInputFocus("preheader");
            }}
            onChange={(event) => {
              onChange({ preheader: event.target.value });
            }}
          />
          <FieldError errors={[preheaderError]} />
        </Field>
      </TabsContent>
      <TabsContent
        value="html"
        forceMount
        className="min-h-0 flex-1 data-[state=inactive]:hidden max-lg:h-[60svh]"
      >
        <CodeEditor
          language="html"
          label="HTML body"
          value={draft.html}
          onChange={(html) => {
            onChange({ html });
          }}
          height="100%"
          readOnly={readOnly}
          invalid={counts.html > 0}
          extensions={extensions}
          diagnostics={diagnosticsFor(problems, "html")}
          onReady={viewRef("html")}
        />
      </TabsContent>
      <TabsContent
        value="text"
        forceMount
        className="flex min-h-0 flex-1 flex-col gap-1 data-[state=inactive]:hidden max-lg:h-[60svh]"
      >
        <p className="text-xs text-muted-foreground">Optional. Derived from the HTML when empty.</p>
        <div className="min-h-0 flex-1">
          <CodeEditor
            language="text"
            label="Plain-text body"
            value={draft.text}
            onChange={(text) => {
              onChange({ text });
            }}
            height="100%"
            readOnly={readOnly}
            invalid={counts.text > 0}
            extensions={extensions}
            diagnostics={diagnosticsFor(problems, "text")}
            onReady={viewRef("text")}
          />
        </div>
      </TabsContent>
      {footer}
    </Tabs>
  );
}
