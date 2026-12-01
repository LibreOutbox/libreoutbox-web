"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useId } from "react";
import { Controller, useForm } from "react-hook-form";

import { DurationInput } from "@/components/duration-input";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { describeDuration } from "@/lib/durations";

import { useFormSync } from "@/features/sequences/hooks/use-form-sync";
import { delaySchema, type DelayValues } from "@/features/sequences/schemas/step-schemas";
import type { StepFormProps } from "./types";

export function DelayStepForm({ config, onChange }: StepFormProps<"DELAY">) {
  const id = useId();
  const form = useForm<DelayValues>({
    resolver: zodResolver(delaySchema),
    mode: "onChange",
    defaultValues: { duration: config.duration },
  });

  useFormSync(form, (values) => {
    onChange({ type: "DELAY", duration: values.duration });
  });

  return (
    <FieldGroup>
      <Controller
        control={form.control}
        name="duration"
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid || undefined}>
            <FieldLabel htmlFor={id}>Wait for</FieldLabel>
            <DurationInput
              id={id}
              value={field.value}
              onChange={field.onChange}
              invalid={fieldState.invalid}
            />
            <FieldDescription>
              {field.value
                ? `${describeDuration(field.value)} (${field.value})`
                : "ISO-8601 duration"}
            </FieldDescription>
            <FieldError errors={[fieldState.error]} />
          </Field>
        )}
      />
    </FieldGroup>
  );
}
