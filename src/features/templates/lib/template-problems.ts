import type { CodeEditorDiagnostic } from "@/components/code-editor";
import type { ApiFieldError } from "@/lib/api/errors";

export const TEMPLATE_PARTS = ["subject", "preheader", "html", "text"] as const;
export type TemplatePart = (typeof TEMPLATE_PARTS)[number];

export const PART_LABELS: Record<TemplatePart, string> = {
  subject: "Subject",
  preheader: "Preheader",
  html: "HTML",
  text: "Plain text",
};

export type TemplateProblem = {
  /** The template part, `template` for render errors, or another field (name, key). */
  field: string;
  code: string;
  message: string;
  line?: number;
  column?: number;
  /** Set when the problem is inside an included partial. */
  partial?: string;
};

function isPart(field: string): field is TemplatePart {
  return (TEMPLATE_PARTS as readonly string[]).includes(field);
}

export function toProblems(fieldErrors: readonly ApiFieldError[]): TemplateProblem[] {
  return fieldErrors.map((error) => ({
    field: error.field,
    code: error.code,
    message: error.message,
    line: error.line,
    column: error.column,
    partial: error.partial,
  }));
}

/** Diagnostics for one editor: problems in this part with a position and not inside a partial. */
export function diagnosticsFor(
  problems: readonly TemplateProblem[],
  part: TemplatePart | "content",
): CodeEditorDiagnostic[] {
  return problems
    .filter((problem) => problem.field === part && !problem.partial && problem.line !== undefined)
    .map((problem) => ({
      line: problem.line ?? 1,
      column: problem.column ?? 1,
      message: `${problem.message} (${problem.code})`,
    }));
}

/** Number of problems per template part, for tab badges. */
export function countByPart(problems: readonly TemplateProblem[]): Record<TemplatePart, number> {
  const counts: Record<TemplatePart, number> = { subject: 0, preheader: 0, html: 0, text: 0 };

  for (const problem of problems) {
    if (isPart(problem.field)) {
      counts[problem.field] += 1;
    }
  }

  return counts;
}

/** Human-readable location, for example "HTML, line 3, column 7 in partial footer". */
export function describeLocation(problem: TemplateProblem): string {
  const parts: string[] = [isPart(problem.field) ? PART_LABELS[problem.field] : problem.field];

  if (problem.line !== undefined) {
    parts.push(`line ${String(problem.line)}`);
  }

  if (problem.column !== undefined) {
    parts.push(`column ${String(problem.column)}`);
  }

  const location = parts.join(", ");

  return problem.partial ? `${location} in partial ${problem.partial}` : location;
}
