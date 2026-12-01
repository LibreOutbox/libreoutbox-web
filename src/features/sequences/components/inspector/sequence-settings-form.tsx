"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useId } from "react";
import { Controller, useForm } from "react-hook-form";

import { DurationInput } from "@/components/duration-input";
import { SelectField } from "@/components/form/select-field";
import { InfoTip } from "@/components/info-tip";
import { TextareaField } from "@/components/form/textarea-field";
import { TextField } from "@/components/form/text-field";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { describeDuration } from "@/lib/durations";

import type { ReentryMode } from "@/features/sequences/lib/definition";
import { useFormSync } from "@/features/sequences/hooks/use-form-sync";
import {
  sequenceSettingsSchema,
  type SequenceSettingsValues,
} from "@/features/sequences/schemas/step-schemas";

const REENTRY_OPTIONS = [
  { value: "ONCE", label: "Once per contact, ever" },
  { value: "AFTER_COMPLETION", label: "Again after the previous run ended" },
  { value: "CONCURRENT", label: "Any time, runs may overlap" },
];

export type SequenceMeta = {
  name: string;
  description: string;
  reentry: ReentryMode;
  maxLifetime: string;
};

export function SequenceSettingsForm({
  value,
  start,
  onChange,
}: {
  value: SequenceMeta;
  start: string | null;
  onChange: (value: SequenceMeta) => void;
}) {
  const lifetimeId = useId();
  const form = useForm<SequenceSettingsValues>({
    resolver: zodResolver(sequenceSettingsSchema),
    mode: "onChange",
    defaultValues: value,
  });

  useFormSync(form, (values) => {
    onChange(values);
  });

  return (
    <FieldGroup>
      <TextField control={form.control} name="name" label="Sequence name" />
      <TextareaField control={form.control} name="description" label="Description" rows={2} />
      <SelectField
        control={form.control}
        name="reentry"
        label="Re-entry"
        info={<InfoTip term="reentry" label="About re-entry" />}
        options={REENTRY_OPTIONS}
      />
      <Controller
        control={form.control}
        name="maxLifetime"
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid || undefined}>
            <div className="flex items-center gap-1">
              <FieldLabel htmlFor={lifetimeId}>Maximum run lifetime</FieldLabel>
              <InfoTip term="maxLifetime" label="About the run lifetime" />
            </div>
            <DurationInput
              id={lifetimeId}
              value={field.value}
              onChange={field.onChange}
              invalid={fieldState.invalid}
              describedBy={`${lifetimeId}-description`}
            />
            <FieldDescription id={`${lifetimeId}-description`}>
              {field.value
                ? `Runs still going after ${describeDuration(field.value)} end as expired.`
                : "No limit: clear the amount to let runs last as long as they need."}
            </FieldDescription>
            <FieldError errors={[fieldState.error]} />
          </Field>
        )}
      />
      <p className="text-sm text-muted-foreground">
        Start step:{" "}
        {start ? (
          <code className="font-mono">{start}</code>
        ) : (
          "not connected (choose the first step in the trigger)"
        )}
      </p>
    </FieldGroup>
  );
}
