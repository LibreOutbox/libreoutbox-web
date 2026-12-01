"use client";

import { Plus, Trash2 } from "lucide-react";
import { useId } from "react";
import {
  Controller,
  useFieldArray,
  useWatch,
  type ArrayPath,
  type Control,
  type FieldValues,
  type Path,
} from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { emptyRow, KEY_VALUE_TYPES, type KeyValueType } from "@/lib/key-value";

type KeyValueFieldsProps<T extends FieldValues> = {
  control: Control<T>;
  name: ArrayPath<T>;
  label: string;
  addLabel?: string;
};

const TYPE_LABELS: Record<KeyValueType, string> = {
  string: "Text",
  number: "Number",
  boolean: "Boolean",
  null: "Null",
  json: "JSON",
};

/** Editable key/value list (JSON object) bound to react-hook-form; rows are validated with `keyValueRowsSchema`. */
export function KeyValueFields<T extends FieldValues>({
  control,
  name,
  label,
  addLabel = "Add attribute",
}: KeyValueFieldsProps<T>) {
  const id = useId();
  const { fields, append, remove } = useFieldArray({ control, name });

  return (
    <fieldset className="space-y-2">
      <legend className="mb-2 text-sm font-medium">{label}</legend>
      {fields.length === 0 ? (
        <p className="text-sm text-muted-foreground">No attributes yet.</p>
      ) : null}
      {fields.map((field, index) => {
        const rowPath = `${name}.${index}` as Path<T>;

        return (
          <div
            key={field.id}
            className="grid grid-cols-[minmax(0,1fr)_7rem_minmax(0,1.4fr)_auto] items-start gap-2"
          >
            <Controller
              control={control}
              name={`${rowPath}.key` as Path<T>}
              render={({ field: keyField, fieldState }) => (
                <div className="space-y-1">
                  <Input
                    {...keyField}
                    value={keyField.value ?? ""}
                    aria-label={`Key ${index + 1}`}
                    placeholder="key"
                    className="font-mono"
                    aria-invalid={fieldState.invalid || undefined}
                    aria-describedby={fieldState.error ? `${id}-${index}-key-error` : undefined}
                  />
                  {fieldState.error ? (
                    <p id={`${id}-${index}-key-error`} className="text-xs text-destructive">
                      {fieldState.error.message}
                    </p>
                  ) : null}
                </div>
              )}
            />
            <Controller
              control={control}
              name={`${rowPath}.type` as Path<T>}
              render={({ field: typeField }) => (
                <NativeSelect
                  className="w-full"
                  aria-label={`Type ${index + 1}`}
                  name={typeField.name}
                  value={typeField.value}
                  onChange={typeField.onChange}
                  onBlur={typeField.onBlur}
                >
                  {KEY_VALUE_TYPES.map((type) => (
                    <NativeSelectOption key={type} value={type}>
                      {TYPE_LABELS[type]}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              )}
            />
            <ValueInput
              control={control}
              rowPath={rowPath}
              index={index}
              errorId={`${id}-${index}-value-error`}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={`Remove attribute ${index + 1}`}
              onClick={() => {
                remove(index);
              }}
            >
              <Trash2 aria-hidden />
            </Button>
          </div>
        );
      })}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => {
          append(emptyRow() as never);
        }}
      >
        <Plus data-icon="inline-start" aria-hidden />
        {addLabel}
      </Button>
    </fieldset>
  );
}

function ValueInput<T extends FieldValues>({
  control,
  rowPath,
  index,
  errorId,
}: {
  control: Control<T>;
  rowPath: Path<T>;
  index: number;
  errorId: string;
}) {
  const type = useWatch({ control, name: `${rowPath}.type` as Path<T> }) as KeyValueType;

  return (
    <Controller
      control={control}
      name={`${rowPath}.value` as Path<T>}
      render={({ field, fieldState }) => {
        const value = (field.value as string | undefined) ?? "";
        const valueError = fieldState.error?.message;

        return (
          <div className="space-y-1">
            {type === "boolean" ? (
              <NativeSelect
                className="w-full"
                aria-label={`Value ${index + 1}`}
                name={field.name}
                value={value}
                onChange={field.onChange}
                onBlur={field.onBlur}
              >
                <NativeSelectOption value="">Choose…</NativeSelectOption>
                <NativeSelectOption value="true">true</NativeSelectOption>
                <NativeSelectOption value="false">false</NativeSelectOption>
              </NativeSelect>
            ) : (
              <Input
                aria-label={`Value ${index + 1}`}
                name={field.name}
                value={type === "null" ? "" : value}
                disabled={type === "null"}
                placeholder={type === "null" ? "null" : type === "json" ? '["a","b"]' : "value"}
                inputMode={type === "number" ? "decimal" : undefined}
                className={type === "json" ? "font-mono" : undefined}
                onChange={field.onChange}
                onBlur={field.onBlur}
                aria-invalid={valueError ? true : undefined}
                aria-describedby={valueError ? errorId : undefined}
              />
            )}
            {valueError ? (
              <p id={errorId} className="text-xs text-destructive">
                {valueError}
              </p>
            ) : null}
          </div>
        );
      }}
    />
  );
}
