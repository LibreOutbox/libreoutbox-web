"use client";

import { useId } from "react";

import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

import type { SettingOption } from "./provider-metadata";

type SettingOptionsProps = {
  label: string;
  options: readonly SettingOption[];
  value: string;
  onChange: (value: string) => void;
  error?: { message?: string | undefined } | undefined;
};

/** A choice whose options each explain what they imply, visible before choosing. */
export function SettingOptions({ label, options, value, onChange, error }: SettingOptionsProps) {
  const id = useId();

  return (
    <Field data-invalid={error ? true : undefined}>
      <span id={`${id}-label`} className="text-sm font-medium">
        {label}
      </span>
      <RadioGroup
        aria-labelledby={`${id}-label`}
        aria-describedby={error ? `${id}-error` : undefined}
        value={value}
        onValueChange={onChange}
        className="gap-2"
      >
        {options.map((option) => {
          const optionId = `${id}-${option.value}`;

          return (
            <div
              key={option.value}
              className="relative flex items-start gap-3 rounded-lg border p-3 transition-colors hover:bg-muted has-[[data-state=checked]]:border-foreground/50 has-[[data-state=checked]]:bg-muted/60"
            >
              <RadioGroupItem
                id={optionId}
                value={option.value}
                aria-describedby={option.description ? `${optionId}-description` : undefined}
                className="mt-0.5"
              />
              <div className="grid min-w-0 flex-1 gap-1">
                <FieldLabel
                  htmlFor={optionId}
                  className="cursor-pointer after:absolute after:inset-0"
                >
                  {option.label}
                </FieldLabel>
                {option.description ? (
                  <FieldDescription id={`${optionId}-description`}>
                    {option.description}
                  </FieldDescription>
                ) : null}
              </div>
            </div>
          );
        })}
      </RadioGroup>
      <FieldError id={`${id}-error`} errors={[error]} />
    </Field>
  );
}
