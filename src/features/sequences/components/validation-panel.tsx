"use client";

import { AlertCircle, CheckCircle2, TriangleAlert } from "lucide-react";

import { TRIGGER_NODE_ID } from "../lib/graph";
import type { ValidationIssue } from "../lib/validation";

type ValidationPanelProps = {
  issues: readonly ValidationIssue[];
  serverIssues: readonly ValidationIssue[] | null;
  onSelect: (nodeId: string) => void;
};

function IssueItem({
  issue,
  onSelect,
}: {
  issue: ValidationIssue;
  onSelect: (nodeId: string) => void;
}) {
  const Icon = issue.severity === "error" ? AlertCircle : TriangleAlert;
  const target =
    issue.stepKey ??
    (issue.path.startsWith("trigger") || issue.path === "start" ? TRIGGER_NODE_ID : null);
  const content = (
    <>
      <Icon
        className={
          issue.severity === "error"
            ? "mt-0.5 size-3.5 shrink-0 text-destructive"
            : "mt-0.5 size-3.5 shrink-0 text-warning"
        }
        aria-hidden
      />
      <span>
        {issue.stepKey ? <code className="mr-1 font-mono">{issue.stepKey}</code> : null}
        {issue.message}
      </span>
    </>
  );

  return (
    <li>
      {target ? (
        <button
          type="button"
          className="flex w-full gap-2 rounded px-1 py-0.5 text-left hover:bg-accent"
          onClick={() => {
            onSelect(target);
          }}
        >
          {content}
        </button>
      ) : (
        <div className="flex gap-2 px-1 py-0.5">{content}</div>
      )}
    </li>
  );
}

/** Lists client-side issues (always current) and the last server validation result. */
export function ValidationPanel({ issues, serverIssues, onSelect }: ValidationPanelProps) {
  return (
    <div className="space-y-3 text-xs" aria-live="polite">
      {issues.length === 0 ? (
        <p className="flex items-center gap-2 text-success">
          <CheckCircle2 className="size-3.5" aria-hidden /> No problems found in the builder.
        </p>
      ) : (
        <div>
          <p className="mb-1 font-medium">
            {issues.length} problem{issues.length === 1 ? "" : "s"}
          </p>
          <ul className="space-y-0.5">
            {issues.map((issue) => (
              <IssueItem key={`${issue.path}-${issue.message}`} issue={issue} onSelect={onSelect} />
            ))}
          </ul>
        </div>
      )}
      {serverIssues ? (
        <div>
          <p className="mb-1 font-medium">Server validation</p>
          {serverIssues.length === 0 ? (
            <p className="flex items-center gap-2 text-success">
              <CheckCircle2 className="size-3.5" aria-hidden /> The server accepts this definition.
            </p>
          ) : (
            <ul className="space-y-0.5">
              {serverIssues.map((issue) => (
                <IssueItem
                  key={`server-${issue.path}-${issue.message}`}
                  issue={issue}
                  onSelect={onSelect}
                />
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
