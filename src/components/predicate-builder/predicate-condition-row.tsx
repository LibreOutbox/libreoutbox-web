"use client";

import { Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { joinPath, splitPath, type PathRoot } from "@/lib/predicates/paths";
import {
  OPERATOR_LABELS,
  PREDICATE_OPERATORS,
  type ConditionNode,
  type PredicateOperator,
  type ValueType,
} from "@/lib/predicates/types";
import type { PredicateIssue } from "@/lib/predicates/validation";

type PredicateConditionRowProps = {
  condition: ConditionNode;
  roots: readonly PathRoot[];
  issues: readonly PredicateIssue[];
  onChange: (condition: ConditionNode) => void;
  onRemove: () => void;
};

const VALUE_TYPE_LABELS: Record<ValueType, string> = {
  string: "Text",
  number: "Number",
  boolean: "Boolean",
};

export function PredicateConditionRow({
  condition,
  roots,
  issues,
  onChange,
  onRemove,
}: PredicateConditionRowProps) {
  const { root, key } = splitPath(condition.path);
  const selectedRoot = root ?? roots[0];
  const pathIssue = issues.find((issue) => issue.field === "path");
  const valueIssue = issues.find((issue) => issue.field === "value");
  const errorId = `${condition.id}-error`;

  function setRoot(rootId: string) {
    const next = roots.find((candidate) => candidate.id === rootId);

    if (!next) {
      return;
    }

    const path = joinPath(next, next.needsKey ? key : "");

    if (next.isBoolean) {
      onChange({
        ...condition,
        path,
        op: "eq",
        valueMode: "literal",
        valueType: "boolean",
        value: "true",
      });
    } else if (selectedRoot?.isBoolean) {
      onChange({ ...condition, path, valueType: "string", value: "" });
    } else {
      onChange({ ...condition, path });
    }
  }

  return (
    <div className="space-y-1" role="group" aria-label="Condition">
      <div className="flex flex-wrap items-center gap-2">
        <NativeSelect
          aria-label="Field"
          value={selectedRoot?.id ?? ""}
          onChange={(event) => {
            setRoot(event.target.value);
          }}
        >
          {roots.map((candidate) => (
            <NativeSelectOption key={candidate.id} value={candidate.id}>
              {candidate.label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        {selectedRoot?.needsKey ? (
          <Input
            aria-label="Key"
            className="w-36 font-mono"
            placeholder="plan"
            value={key}
            onChange={(event) => {
              onChange({ ...condition, path: joinPath(selectedRoot, event.target.value) });
            }}
            aria-invalid={pathIssue ? true : undefined}
            aria-describedby={pathIssue ? errorId : undefined}
          />
        ) : null}
        <NativeSelect
          aria-label="Operator"
          value={condition.op}
          onChange={(event) => {
            onChange({ ...condition, op: event.target.value as PredicateOperator });
          }}
        >
          {PREDICATE_OPERATORS.map((op) => (
            <NativeSelectOption key={op} value={op}>
              {OPERATOR_LABELS[op]}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        {condition.op === "exists" ? null : (
          <>
            <NativeSelect
              aria-label="Value type"
              value={condition.valueMode === "path" ? "path" : condition.valueType}
              onChange={(event) => {
                const next = event.target.value;
                onChange(
                  next === "path"
                    ? { ...condition, valueMode: "path", value: "" }
                    : { ...condition, valueMode: "literal", valueType: next as ValueType },
                );
              }}
            >
              {(Object.keys(VALUE_TYPE_LABELS) as ValueType[]).map((type) => (
                <NativeSelectOption key={type} value={type}>
                  {VALUE_TYPE_LABELS[type]}
                </NativeSelectOption>
              ))}
              <NativeSelectOption value="path">Another field</NativeSelectOption>
            </NativeSelect>
            {condition.valueMode === "literal" &&
            condition.valueType === "boolean" &&
            condition.op !== "in" ? (
              <NativeSelect
                aria-label="Value"
                value={condition.value}
                onChange={(event) => {
                  onChange({ ...condition, value: event.target.value });
                }}
              >
                <NativeSelectOption value="">Choose…</NativeSelectOption>
                <NativeSelectOption value="true">true</NativeSelectOption>
                <NativeSelectOption value="false">false</NativeSelectOption>
              </NativeSelect>
            ) : (
              <Input
                aria-label="Value"
                className="min-w-40 flex-1"
                placeholder={
                  condition.valueMode === "path"
                    ? "contact.attributes.limit"
                    : condition.op === "in"
                      ? "pro, team"
                      : "value"
                }
                value={condition.value}
                onChange={(event) => {
                  onChange({ ...condition, value: event.target.value });
                }}
                aria-invalid={valueIssue ? true : undefined}
                aria-describedby={valueIssue ? errorId : undefined}
              />
            )}
          </>
        )}
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Remove condition"
          onClick={onRemove}
        >
          <Trash2 aria-hidden />
        </Button>
      </div>
      {(pathIssue ?? valueIssue) ? (
        <p id={errorId} className="text-xs text-destructive">
          {(pathIssue ?? valueIssue)?.message}
        </p>
      ) : null}
    </div>
  );
}
