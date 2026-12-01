"use client";

import { useId, type ReactNode } from "react";
import { Controller, type Control, type FieldPath, type FieldValues } from "react-hook-form";

import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";

export type SelectOption = { value: string; label: string; disabled?: boolean };

type SelectFieldProps<T extends FieldValues> = {
  control: Control<T>;
  name: FieldPath<T>;
  label: ReactNode;
  options: readonly SelectOption[];
  description?: ReactNode;
  /** Rendered next to the label but outside it (for example an InfoTip button). */
  info?: ReactNode;
  /** Adds an empty first option (value `""`) with this label. */
  placeholder?: string;
  disabled?: boolean;
  className?: string;
};

/** Native `<select>` (accessible and keyboard friendly everywhere) bound to react-hook-form. */
export function SelectField<T extends FieldValues>({
  control,
  name,
  label,
  options,
  description,
  info,
  placeholder,
  disabled,
  className,
}: SelectFieldProps<T>) {
  const id = useId();

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid || undefined} className={className}>
          {info ? (
            <div className="flex items-center gap-1">
              <FieldLabel htmlFor={id}>{label}</FieldLabel>
              {info}
            </div>
          ) : (
            <FieldLabel htmlFor={id}>{label}</FieldLabel>
          )}
          <NativeSelect
            id={id}
            className="w-full"
            name={field.name}
            ref={field.ref}
            value={field.value ?? ""}
            onChange={field.onChange}
            onBlur={field.onBlur}
            disabled={disabled}
            aria-invalid={fieldState.invalid || undefined}
            aria-describedby={
              fieldState.error ? `${id}-error` : description ? `${id}-description` : undefined
            }
          >
            {placeholder !== undefined ? (
              <NativeSelectOption value="">{placeholder}</NativeSelectOption>
            ) : null}
            {options.map((option) => (
              <NativeSelectOption
                key={option.value}
                value={option.value}
                disabled={option.disabled}
              >
                {option.label}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          {description ? (
            <FieldDescription id={`${id}-description`}>{description}</FieldDescription>
          ) : null}
          <FieldError id={`${id}-error`} errors={[fieldState.error]} />
        </Field>
      )}
    />
  );
}
