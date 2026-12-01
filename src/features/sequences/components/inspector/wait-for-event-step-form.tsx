"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useId } from "react";
import { Controller, useForm } from "react-hook-form";

import { DurationInput } from "@/components/duration-input";
import { TextField } from "@/components/form/text-field";
import { InfoTip } from "@/components/info-tip";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { EVENT_NAME, sanitizeKey } from "@/lib/key-format";

import { useFormSync } from "@/features/sequences/hooks/use-form-sync";
import {
  waitForEventSchema,
  type WaitForEventValues,
} from "@/features/sequences/schemas/step-schemas";
import type { StepFormProps } from "./types";

export function WaitForEventStepForm({ config, onChange }: StepFormProps<"WAIT_FOR_EVENT">) {
  const id = useId();
  const form = useForm<WaitForEventValues>({
    resolver: zodResolver(waitForEventSchema),
    mode: "onChange",
    defaultValues: { event: config.event, timeout: config.timeout },
  });

  useFormSync(form, (values) => {
    onChange({ type: "WAIT_FOR_EVENT", event: values.event, timeout: values.timeout });
  });

  return (
    <FieldGroup>
      <TextField
        control={form.control}
        name="event"
        label="Event name"
        placeholder="plan.upgraded"
        info={<InfoTip term="waitForEvent" label="About matching events" />}
        inputClassName="font-mono"
        autoCapitalize="none"
        spellCheck={false}
        transform={(value) => sanitizeKey(value, EVENT_NAME)}
      />
      <Controller
        control={form.control}
        name="timeout"
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid || undefined}>
            <FieldLabel htmlFor={id}>Give up after</FieldLabel>
            <DurationInput
              id={id}
              value={field.value}
              onChange={field.onChange}
              invalid={fieldState.invalid}
            />
            <FieldDescription>Then continues on “timed out”.</FieldDescription>
            <FieldError errors={[fieldState.error]} />
          </Field>
        )}
      />
    </FieldGroup>
  );
}
