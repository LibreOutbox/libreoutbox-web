"use client";

import { useId, type ComponentProps, type ReactNode } from "react";
import { Controller, type Control, type FieldPath, type FieldValues } from "react-hook-form";

import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

type TextFieldProps<T extends FieldValues> = {
  control: Control<T>;
  name: FieldPath<T>;
  label: ReactNode;
  description?: ReactNode;
  /** The description is a hint that an error replaces, instead of showing both. */
  hideDescriptionOnError?: boolean;
  /** Rendered next to the label but outside it (for example an InfoTip button). */
  info?: ReactNode;
  className?: string;
  inputClassName?: string;
  /** Called after the field value changes (for example to derive another field). */
  onValueChange?: (value: string) => void;
  /** Rewrites typed text before it is stored (for example to keep a key in the server's format). */
  transform?: (value: string) => string;
} & Pick<
  ComponentProps<typeof Input>,
  | "type"
  | "placeholder"
  | "autoComplete"
  | "autoFocus"
  | "disabled"
  | "inputMode"
  | "maxLength"
  | "min"
  | "max"
  | "step"
  | "readOnly"
  | "autoCapitalize"
  | "spellCheck"
>;

/** A labelled text input bound to react-hook-form, with description and error wired for screen readers. */
export function TextField<T extends FieldValues>({
  control,
  name,
  label,
  description,
  hideDescriptionOnError = false,
  info,
  className,
  inputClassName,
  onValueChange,
  transform,
  type = "text",
  ...inputProps
}: TextFieldProps<T>) {
  const id = useId();
  const descriptionId = `${id}-description`;
  const errorId = `${id}-error`;

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const shownDescription =
          hideDescriptionOnError && fieldState.error ? undefined : description;

        return (
          <Field data-invalid={fieldState.invalid || undefined} className={className}>
            {info ? (
              <div className="flex items-center gap-1">
                <FieldLabel htmlFor={id}>{label}</FieldLabel>
                {info}
              </div>
            ) : (
              <FieldLabel htmlFor={id}>{label}</FieldLabel>
            )}
            <Input
              id={id}
              type={type}
              className={inputClassName}
              {...inputProps}
              name={field.name}
              ref={field.ref}
              value={field.value ?? ""}
              onChange={(event) => {
                const value = transform ? transform(event.target.value) : event.target.value;
                field.onChange(type === "number" ? event.target.valueAsNumber : value);
                onValueChange?.(value);
              }}
              onBlur={field.onBlur}
              aria-invalid={fieldState.invalid || undefined}
              aria-describedby={
                [shownDescription ? descriptionId : null, fieldState.error ? errorId : null]
                  .filter(Boolean)
                  .join(" ") || undefined
              }
            />
            {shownDescription ? (
              <FieldDescription id={descriptionId}>{shownDescription}</FieldDescription>
            ) : null}
            <FieldError id={errorId} errors={[fieldState.error]} />
          </Field>
        );
      }}
    />
  );
}
