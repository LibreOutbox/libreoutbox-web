"use client";

import { useId } from "react";

import { Field, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";

export type BranchFieldItem = { handle: string; label: string; target: string | null };

type BranchFieldsProps = {
  legend: string;
  branches: readonly BranchFieldItem[];
  /** Step keys a branch may point to. */
  targets: readonly string[];
  /** Text of the empty choice, for example "End the run". */
  emptyLabel: string;
  onChange: (handle: string, target: string | null) => void;
};

/**
 * Chooses the step each branch continues with. It is the keyboard and touch alternative to dragging
 * connections on the canvas, and the only way to connect steps in the phone step list.
 */
export function BranchFields({
  legend,
  branches,
  targets,
  emptyLabel,
  onChange,
}: BranchFieldsProps) {
  const id = useId();

  if (branches.length === 0) {
    return null;
  }

  return (
    <FieldSet>
      <FieldLegend variant="label">{legend}</FieldLegend>
      {branches.map((branch) => {
        const fieldId = `${id}-${branch.handle}`;
        const options =
          branch.target && !targets.includes(branch.target) ? [branch.target, ...targets] : targets;

        return (
          <Field key={branch.handle}>
            <FieldLabel htmlFor={fieldId} className="capitalize">
              {branch.label}
            </FieldLabel>
            <NativeSelect
              id={fieldId}
              className="w-full"
              value={branch.target ?? ""}
              onChange={(event) => {
                onChange(branch.handle, event.target.value || null);
              }}
            >
              <NativeSelectOption value="">{emptyLabel}</NativeSelectOption>
              {options.map((key) => (
                <NativeSelectOption key={key} value={key}>
                  {key}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
        );
      })}
    </FieldSet>
  );
}
