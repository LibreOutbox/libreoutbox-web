"use client";

import type { FieldPath, FieldPathValue, FieldValues, UseFormReturn } from "react-hook-form";

import { InfoTip } from "@/components/info-tip";
import { useDerivedKey } from "@/hooks/use-derived-key";
import { GLOSSARY } from "@/lib/glossary";
import type { KeyFormat } from "@/lib/key-format";

import { TextField } from "./text-field";

type NameKeyFieldsProps<T extends FieldValues> = {
  form: UseFormReturn<T>;
  nameField: FieldPath<T>;
  keyField: FieldPath<T>;
  format: KeyFormat;
  /** False for an existing resource: renaming it never changes its key. */
  linked?: boolean;
  namePlaceholder?: string;
  keyPlaceholder?: string;
  autoFocus?: boolean;
  className?: string;
};

/**
 * A human-readable "Name" and the machine "Key" derived from it. The key follows the name (in the
 * server's exact format) until it is edited by hand; typed keys are cleaned as you type and
 * validated by the form's schema with the same pattern as the server.
 */
export function NameKeyFields<T extends FieldValues>({
  form,
  nameField,
  keyField,
  format,
  linked = true,
  namePlaceholder,
  keyPlaceholder,
  autoFocus,
  className = "grid gap-4 sm:grid-cols-2",
}: NameKeyFieldsProps<T>) {
  const derived = useDerivedKey(format, linked);

  return (
    <div className={className}>
      <TextField
        control={form.control}
        name={nameField}
        label="Name"
        placeholder={namePlaceholder}
        autoFocus={autoFocus}
        onValueChange={(name) => {
          const key = derived.keyForName(name);

          if (key !== null) {
            form.setValue(keyField, key as FieldPathValue<T, FieldPath<T>>, {
              shouldDirty: true,
              shouldValidate: form.formState.isSubmitted,
            });
          }
        }}
      />
      <TextField
        control={form.control}
        name={keyField}
        label="Key"
        placeholder={keyPlaceholder}
        inputClassName="font-mono"
        autoCapitalize="none"
        spellCheck={false}
        maxLength={format.maxLength}
        transform={derived.keyInput}
        info={
          <InfoTip label="About keys">
            {GLOSSARY.resourceKey} {format.rule}
          </InfoTip>
        }
      />
    </div>
  );
}
