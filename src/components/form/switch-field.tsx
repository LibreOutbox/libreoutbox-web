"use client";

import { useId, type ReactNode } from "react";
import { Controller, type Control, type FieldPath, type FieldValues } from "react-hook-form";

import { Field, FieldContent, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Switch } from "@/components/ui/switch";

type SwitchFieldProps<T extends FieldValues> = {
  control: Control<T>;
  name: FieldPath<T>;
  label: ReactNode;
  description?: ReactNode;
  /** Rendered next to the label but outside it (for example an InfoTip button). */
  info?: ReactNode;
  disabled?: boolean;
};

export function SwitchField<T extends FieldValues>({
  control,
  name,
  label,
  description,
  info,
  disabled,
}: SwitchFieldProps<T>) {
  const id = useId();

  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <Field orientation="horizontal">
          <Switch
            id={id}
            name={field.name}
            checked={Boolean(field.value)}
            onCheckedChange={field.onChange}
            onBlur={field.onBlur}
            disabled={disabled}
            aria-describedby={description ? `${id}-description` : undefined}
          />
          <FieldContent>
            {info ? (
              <div className="flex items-center gap-1">
                <FieldLabel htmlFor={id}>{label}</FieldLabel>
                {info}
              </div>
            ) : (
              <FieldLabel htmlFor={id}>{label}</FieldLabel>
            )}
            {description ? (
              <FieldDescription id={`${id}-description`}>{description}</FieldDescription>
            ) : null}
          </FieldContent>
        </Field>
      )}
    />
  );
}
