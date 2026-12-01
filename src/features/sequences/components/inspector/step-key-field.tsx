"use client";

import { useState } from "react";

import { InfoTip } from "@/components/info-tip";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { sanitizeKey, STEP_KEY } from "@/lib/key-format";

import { validateStepKey } from "@/features/sequences/lib/definition";

type StepKeyFieldProps = {
  stepKey: string;
  otherKeys: readonly string[];
  onRename: (key: string) => void;
};

/** Renames a step on blur or Enter; invalid or duplicate keys are rejected with a message. */
export function StepKeyField({ stepKey, otherKeys, onRename }: StepKeyFieldProps) {
  const [draft, setDraft] = useState(stepKey);
  const error = draft === stepKey ? null : validateStepKey(draft.trim(), otherKeys);

  function apply() {
    const next = draft.trim();

    if (next !== stepKey && !validateStepKey(next, otherKeys)) {
      onRename(next);
    }
  }

  return (
    <Field data-invalid={error ? true : undefined}>
      <div className="flex items-center gap-1">
        <FieldLabel htmlFor="step-key">Step key</FieldLabel>
        <InfoTip term="stepKey" label="About step keys" />
      </div>
      <Input
        id="step-key"
        className="font-mono"
        autoCapitalize="none"
        spellCheck={false}
        maxLength={STEP_KEY.maxLength}
        value={draft}
        onChange={(event) => {
          setDraft(sanitizeKey(event.target.value, STEP_KEY));
        }}
        onBlur={apply}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            apply();
          }
        }}
        aria-invalid={error ? true : undefined}
      />
      <FieldError errors={error ? [{ message: error }] : []} />
    </Field>
  );
}
