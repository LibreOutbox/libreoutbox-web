"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";

import { PredicateEditor } from "@/components/predicate-builder/predicate-editor";
import { FieldError } from "@/components/ui/field";

import { useFormSync } from "@/features/sequences/hooks/use-form-sync";
import { conditionSchema, type ConditionValues } from "@/features/sequences/schemas/step-schemas";
import type { StepFormProps } from "./types";

/** Reuses the audience predicate builder, with event and run data available. */
export function ConditionStepForm({ config, onChange }: StepFormProps<"CONDITION">) {
  const form = useForm<ConditionValues>({
    resolver: zodResolver(conditionSchema),
    mode: "onChange",
    defaultValues: { condition: config.condition, valid: true },
  });

  useFormSync(form, (values) => {
    onChange({ type: "CONDITION", condition: values.condition ?? {} });
  });

  return (
    <div className="space-y-2">
      <p className="text-sm text-muted-foreground">Matching contacts continue on “yes”.</p>
      <Controller
        control={form.control}
        name="condition"
        render={({ field }) => (
          <PredicateEditor
            defaultValue={field.value}
            scopes={["contact", "event", "run"]}
            onChange={(predicate, valid) => {
              form.setValue("valid", valid, { shouldValidate: true });
              field.onChange(predicate);
            }}
          />
        )}
      />
      <FieldError errors={[form.formState.errors.valid]} />
    </div>
  );
}
