"use client";

import { useId, type ReactNode } from "react";
import { Controller, type Control, type FieldPath, type FieldValues } from "react-hook-form";

import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";

type TextareaFieldProps<T extends FieldValues> = {
  control: Control<T>;
  name: FieldPath<T>;
  label: ReactNode;
  description?: ReactNode;
  /** Rendered next to the label but outside it (for example an InfoTip button). */
  info?: ReactNode;
  placeholder?: string;
  rows?: number;
  className?: string;
  disabled?: boolean;
};

export function TextareaField<T extends FieldValues>({
  control,
  name,
  label,
  description,
  info,
  className,
  ...textareaProps
}: TextareaFieldProps<T>) {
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
          <Textarea
            id={id}
            {...textareaProps}
            name={field.name}
            ref={field.ref}
            value={field.value ?? ""}
            onChange={field.onChange}
            onBlur={field.onBlur}
            aria-invalid={fieldState.invalid || undefined}
            aria-describedby={
              fieldState.error ? `${id}-error` : description ? `${id}-description` : undefined
            }
          />
          {description ? (
            <FieldDescription id={`${id}-description`}>{description}</FieldDescription>
          ) : null}
          <FieldError id={`${id}-error`} errors={[fieldState.error]} />
        </Field>
      )}
    />
  );
}
