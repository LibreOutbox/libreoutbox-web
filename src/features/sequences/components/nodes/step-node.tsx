"use client";

import { Handle, Position, type NodeProps } from "@xyflow/react";
import { AlertCircle } from "lucide-react";

import { cn } from "@/lib/utils";

import { branchesOf, BRANCH_LABELS } from "@/features/sequences/lib/definition";
import type { StepNode as StepNodeType } from "@/features/sequences/lib/graph";
import { STEP_CATALOG } from "@/features/sequences/lib/step-catalog";
import { summarizeStep } from "@/features/sequences/lib/summaries";
import { useBuilderIssues } from "../builder-context";
import { STEP_ICONS } from "../step-icons";

/** Canvas node for every step type: icon, key, summary and one output handle per branch. */
export function StepNode({ id, data, selected }: NodeProps<StepNodeType>) {
  const { issuesByStep } = useBuilderIssues();
  const issues = issuesByStep.get(id) ?? [];
  const hasError = issues.some((issue) => issue.severity === "error");
  const Icon = STEP_ICONS[data.step.type];
  const branches = branchesOf(data.step.type);

  return (
    <div
      className={cn(
        "w-[260px] rounded-lg border bg-card text-card-foreground shadow-xs transition-shadow",
        selected && "ring-2 ring-ring",
        hasError && "border-destructive",
      )}
      aria-label={`${STEP_CATALOG[data.step.type].label} step ${data.key}`}
    >
      <Handle
        type="target"
        position={Position.Top}
        className="!size-2.5 !border-2 !border-background !bg-muted-foreground"
      />
      <div className="flex items-center gap-2 border-b px-3 py-2">
        <span className="flex size-6 items-center justify-center rounded-md bg-brand/12 text-brand">
          <Icon className="size-3.5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
            {STEP_CATALOG[data.step.type].label}
          </p>
          <p className="truncate font-mono text-xs font-medium">{data.key}</p>
        </div>
        {issues.length > 0 ? (
          <AlertCircle
            className={cn("size-4", hasError ? "text-destructive" : "text-warning")}
            aria-label={`${String(issues.length)} issue${issues.length === 1 ? "" : "s"}`}
          />
        ) : null}
      </div>
      <p className="line-clamp-2 px-3 py-2 text-xs text-muted-foreground">
        {summarizeStep(data.step)}
      </p>
      {branches.length > 0 ? (
        <div className="flex justify-around border-t px-2 pt-1 pb-2">
          {branches.map((branch) => (
            <div key={branch} className="relative flex flex-col items-center">
              <span className="text-[10px] text-muted-foreground">{BRANCH_LABELS[branch]}</span>
              <Handle
                type="source"
                id={branch}
                position={Position.Bottom}
                className="!relative !top-auto !left-auto !mt-1 !size-3 !transform-none !border-2 !border-background !bg-brand"
                aria-label={`${BRANCH_LABELS[branch]} branch of ${data.key}`}
              />
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
