"use client";

import { FolderPlus, Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Switch } from "@/components/ui/switch";
import type { PathRoot } from "@/lib/predicates/paths";
import { createCondition, createGroup } from "@/lib/predicates/tree";
import type { GroupNode, PredicateNode } from "@/lib/predicates/types";
import type { PredicateIssue } from "@/lib/predicates/validation";
import { cn } from "@/lib/utils";

import { PredicateConditionRow } from "./predicate-condition-row";

type PredicateGroupEditorProps = {
  group: GroupNode;
  roots: readonly PathRoot[];
  issues: readonly PredicateIssue[];
  depth: number;
  onChange: (group: GroupNode) => void;
  onRemove?: () => void;
};

const MAX_DEPTH = 3;

/** One all/any group with its conditions and nested groups (recursive). */
export function PredicateGroupEditor({
  group,
  roots,
  issues,
  depth,
  onChange,
  onRemove,
}: PredicateGroupEditorProps) {
  const groupIssue = issues.find((issue) => issue.nodeId === group.id);
  const defaultPath = roots[0] ? (roots[0].needsKey ? roots[0].path : roots[0].path) : "";

  function replaceChild(index: number, child: PredicateNode) {
    onChange({
      ...group,
      children: group.children.map((current, position) => (position === index ? child : current)),
    });
  }

  function removeChild(index: number) {
    onChange({ ...group, children: group.children.filter((_, position) => position !== index) });
  }

  return (
    <div
      role="group"
      aria-label={depth === 0 ? "Conditions" : "Condition group"}
      className={cn(
        "space-y-3 rounded-lg border p-3",
        depth > 0 && "bg-muted/30",
        groupIssue && "border-destructive",
      )}
    >
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-muted-foreground">Match</span>
        <NativeSelect
          size="sm"
          aria-label="Combinator"
          value={group.combinator}
          onChange={(event) => {
            onChange({ ...group, combinator: event.target.value as GroupNode["combinator"] });
          }}
        >
          <NativeSelectOption value="all">all</NativeSelectOption>
          <NativeSelectOption value="any">any</NativeSelectOption>
        </NativeSelect>
        <span className="text-muted-foreground">of the following</span>
        <label className="ml-auto flex items-center gap-2 text-xs text-muted-foreground">
          <Switch
            size="sm"
            checked={group.negate}
            onCheckedChange={(negate) => {
              onChange({ ...group, negate });
            }}
            aria-label="Negate group"
          />
          Negate
        </label>
        {onRemove ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Remove group"
            onClick={onRemove}
          >
            <Trash2 aria-hidden />
          </Button>
        ) : null}
      </div>

      {group.children.length === 0 && depth === 0 ? (
        <p className="text-sm text-muted-foreground">
          {roots.every((root) => root.scope === "contact")
            ? "No conditions: matches every contact."
            : "No conditions: always matches."}
        </p>
      ) : null}

      {group.children.map((child, index) =>
        child.kind === "condition" ? (
          <PredicateConditionRow
            key={child.id}
            condition={child}
            roots={roots}
            issues={issues.filter((issue) => issue.nodeId === child.id)}
            onChange={(next) => {
              replaceChild(index, next);
            }}
            onRemove={() => {
              removeChild(index);
            }}
          />
        ) : (
          <PredicateGroupEditor
            key={child.id}
            group={child}
            roots={roots}
            issues={issues}
            depth={depth + 1}
            onChange={(next) => {
              replaceChild(index, next);
            }}
            onRemove={() => {
              removeChild(index);
            }}
          />
        ),
      )}

      {groupIssue ? <p className="text-xs text-destructive">{groupIssue.message}</p> : null}

      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            onChange({
              ...group,
              children: [...group.children, createCondition({ path: defaultPath })],
            });
          }}
        >
          <Plus data-icon="inline-start" aria-hidden />
          Add condition
        </Button>
        {depth < MAX_DEPTH ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              onChange({
                ...group,
                children: [
                  ...group.children,
                  createGroup({
                    combinator: "any",
                    children: [createCondition({ path: defaultPath })],
                  }),
                ],
              });
            }}
          >
            <FolderPlus data-icon="inline-start" aria-hidden />
            Add group
          </Button>
        ) : null}
      </div>
    </div>
  );
}
