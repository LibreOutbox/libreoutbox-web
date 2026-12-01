"use client";

import { STEP_TYPES, type StepType } from "../lib/definition";
import { STEP_CATALOG, STEP_DRAG_TYPE } from "../lib/step-catalog";
import { STEP_ICONS } from "./step-icons";

/** Step types to drag onto the canvas; clicking (or Enter) adds the step without dragging. */
export function StepPalette({
  onAdd,
  disabled,
}: {
  onAdd: (type: StepType) => void;
  disabled?: boolean;
}) {
  return (
    <div className="space-y-1.5" aria-label="Step palette" role="group">
      <p className="px-1 text-xs font-medium tracking-wide text-muted-foreground uppercase">
        Steps
      </p>
      {STEP_TYPES.map((type) => {
        const Icon = STEP_ICONS[type];

        return (
          <button
            key={type}
            type="button"
            draggable={!disabled}
            disabled={disabled}
            onDragStart={(event) => {
              event.dataTransfer.setData(STEP_DRAG_TYPE, type);
              event.dataTransfer.effectAllowed = "move";
            }}
            onClick={() => {
              onAdd(type);
            }}
            className="flex w-full cursor-grab items-start gap-2 rounded-md border bg-card p-2 text-left text-sm transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
            title={STEP_CATALOG[type].description}
            aria-label={STEP_CATALOG[type].label}
          >
            <Icon className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
            <span>
              <span className="block font-medium">{STEP_CATALOG[type].label}</span>
              <span className="block text-xs text-muted-foreground">
                {STEP_CATALOG[type].description}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
