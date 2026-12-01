"use client";

import { Handle, Position, type NodeProps } from "@xyflow/react";
import { AlertCircle } from "lucide-react";

import { cn } from "@/lib/utils";

import {
  TRIGGER_HANDLE,
  type TriggerNode as TriggerNodeType,
} from "@/features/sequences/lib/graph";
import { summarizeTrigger } from "@/features/sequences/lib/summaries";
import { useBuilderIssues } from "../builder-context";
import { TRIGGER_ICON } from "../step-icons";

const TRIGGER_LABELS = {
  EVENT: "Event trigger",
  MANUAL: "Manual trigger",
  SCHEDULE: "Schedule trigger",
} as const;

/** The sequence entry point; its single output is the start step. */
export function TriggerNode({ data, selected }: NodeProps<TriggerNodeType>) {
  const { triggerIssues } = useBuilderIssues();
  const Icon = TRIGGER_ICON;

  return (
    <div
      className={cn(
        "w-[260px] rounded-lg border border-brand/50 bg-brand/5 shadow-xs",
        selected && "ring-2 ring-ring",
        triggerIssues.length > 0 && "border-destructive",
      )}
      aria-label={TRIGGER_LABELS[data.trigger.type]}
    >
      <div className="flex items-center gap-2 px-3 py-2">
        <span className="flex size-6 items-center justify-center rounded-md bg-brand text-brand-foreground">
          <Icon className="size-3.5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
            {TRIGGER_LABELS[data.trigger.type]}
          </p>
          <p className="truncate text-xs">{summarizeTrigger(data.trigger)}</p>
        </div>
        {triggerIssues.length > 0 ? (
          <AlertCircle className="size-4 text-destructive" aria-label="Trigger has issues" />
        ) : null}
      </div>
      <div className="flex justify-center pb-2">
        <Handle
          type="source"
          id={TRIGGER_HANDLE}
          position={Position.Bottom}
          className="!relative !top-auto !left-auto !size-3 !transform-none !border-2 !border-background !bg-brand"
          aria-label="Start step connection"
        />
      </div>
    </div>
  );
}
