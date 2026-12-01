"use client";

import { Plus, Settings2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import {
  BRANCH_LABELS,
  branchesOf,
  getBranchTarget,
  STEP_TYPES,
  type StepType,
  type SequenceDefinition,
} from "../lib/definition";
import { TRIGGER_NODE_ID } from "../lib/graph";
import { STEP_CATALOG } from "../lib/step-catalog";
import { orderStepKeys } from "../lib/step-order";
import { summarizeStep, summarizeTrigger } from "../lib/summaries";
import type { ValidationIssue } from "../lib/validation";
import { STEP_ICONS, TRIGGER_ICON } from "./step-icons";
import { StepListItem } from "./step-list-item";

type SequenceStepListProps = {
  definition: SequenceDefinition;
  issuesByStep: ReadonlyMap<string, ValidationIssue[]>;
  triggerIssues: readonly ValidationIssue[];
  canWrite: boolean;
  /** Opens the editor of a step, or of the trigger with {@link TRIGGER_NODE_ID}. */
  onEdit: (id: string) => void;
  onEditSettings: () => void;
  onAdd: (type: StepType) => void;
};

/**
 * The phone version of the builder: the trigger and the steps as a vertical timeline in reading
 * order. Tapping an entry opens its editor; branches are chosen there instead of dragged.
 */
export function SequenceStepList({
  definition,
  issuesByStep,
  triggerIssues,
  canWrite,
  onEdit,
  onEditSettings,
  onAdd,
}: SequenceStepListProps) {
  const keys = orderStepKeys(definition);

  return (
    <section aria-label="Sequence steps" className="space-y-3">
      <ol className="relative space-y-3 before:absolute before:top-4 before:bottom-4 before:left-7 before:w-px before:bg-border">
        <li className="relative">
          <StepListItem
            icon={TRIGGER_ICON}
            kind="Trigger"
            title={definition.trigger.type.toLowerCase()}
            summary={summarizeTrigger(definition.trigger)}
            branches={[{ label: "first step", target: definition.start }]}
            issues={triggerIssues}
            onEdit={() => {
              onEdit(TRIGGER_NODE_ID);
            }}
          />
        </li>
        {keys.map((key) => {
          const step = definition.steps[key];

          if (!step) {
            return null;
          }

          return (
            <li key={key} className="relative">
              <StepListItem
                icon={STEP_ICONS[step.type]}
                kind={STEP_CATALOG[step.type].label}
                title={key}
                summary={summarizeStep(step)}
                branches={branchesOf(step.type).map((branch) => ({
                  label: BRANCH_LABELS[branch],
                  target: getBranchTarget(step, branch) ?? null,
                }))}
                issues={issuesByStep.get(key) ?? []}
                onEdit={() => {
                  onEdit(key);
                }}
              />
            </li>
          );
        })}
      </ol>
      {keys.length === 0 ? (
        <p className="text-center text-sm text-muted-foreground">No steps yet.</p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {canWrite ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button className="flex-1">
                <Plus data-icon="inline-start" aria-hidden />
                Add step
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-64">
              {STEP_TYPES.map((type) => {
                const Icon = STEP_ICONS[type];

                return (
                  <DropdownMenuItem
                    key={type}
                    onSelect={() => {
                      onAdd(type);
                    }}
                  >
                    <Icon aria-hidden />
                    {STEP_CATALOG[type].label}
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
        <Button variant="outline" className="flex-1" onClick={onEditSettings}>
          <Settings2 data-icon="inline-start" aria-hidden />
          Settings
        </Button>
      </div>
    </section>
  );
}
