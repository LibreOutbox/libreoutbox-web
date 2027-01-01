"use client";

import { useId } from "react";
import { Controller, type Control } from "react-hook-form";

import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Switch } from "@/components/ui/switch";

import type { ProviderSetting } from "../api/providers";
import type { ProviderFormValues } from "../lib/provider-settings";
import type { SettingOption } from "./provider-metadata";
import { SettingOptions } from "./setting-options";

type ProviderSettingFieldProps = {
  control: Control<ProviderFormValues>;
  setting: ProviderSetting;
  /** The secret is stored on the server (shown as "stored", never returned). */
  stored: boolean;
  /** Explains each value of an ENUM setting; shown instead of the raw values. */
  options?: readonly SettingOption[] | undefined;
};

/** Renders one provider setting from its descriptor; secret values are write-only. */
export function ProviderSettingField({
  control,
  setting,
  stored,
  options,
}: ProviderSettingFieldProps) {
  const id = useId();
  const descriptionId = `${id}-description`;

  return (
    <Controller
      control={control}
      name={`settings.${setting.name}`}
      render={({ field, fieldState }) => {
        if (setting.type === "BOOLEAN") {
          return (
            <Field orientation="horizontal" className="justify-between">
              <div className="space-y-1">
                <FieldLabel htmlFor={id}>{setting.label}</FieldLabel>
                {setting.description ? (
                  <FieldDescription id={descriptionId}>{setting.description}</FieldDescription>
                ) : null}
              </div>
              <Switch
                id={id}
                checked={field.value === true}
                onCheckedChange={field.onChange}
                aria-describedby={setting.description ? descriptionId : undefined}
              />
            </Field>
          );
        }

        const value = typeof field.value === "string" ? field.value : "";

        if (setting.type === "ENUM" && options) {
          return (
            <SettingOptions
              label={setting.label}
              // Only values the server accepts are offered, also when it is older or newer.
              options={setting.allowedValues.map(
                (allowed) =>
                  options.find((option) => option.value === allowed) ?? {
                    value: allowed,
                    label: allowed,
                    description: "",
                  },
              )}
              value={value}
              onChange={field.onChange}
              error={fieldState.error}
            />
          );
        }

        const describedBy = fieldState.error
          ? `${id}-error`
          : setting.description || setting.secret
            ? descriptionId
            : undefined;
        const secretHint = setting.secret
          ? stored
            ? "Stored securely. Leave empty to keep it; type a new value to replace it."
            : "Write-only: it is stored encrypted and never shown again."
          : null;

        return (
          <Field data-invalid={fieldState.invalid || undefined}>
            <FieldLabel htmlFor={id}>
              {setting.label}
              {setting.required ? null : (
                <span className="font-normal text-muted-foreground"> (optional)</span>
              )}
            </FieldLabel>
            {setting.type === "ENUM" ? (
              <NativeSelect
                id={id}
                className="w-full"
                value={value}
                onChange={field.onChange}
                aria-invalid={fieldState.invalid || undefined}
                aria-describedby={describedBy}
              >
                {setting.required ? (
                  <NativeSelectOption value="" disabled>
                    Choose {setting.label}
                  </NativeSelectOption>
                ) : (
                  <NativeSelectOption value="">Not set</NativeSelectOption>
                )}
                {setting.allowedValues.map((option) => (
                  <NativeSelectOption key={option} value={option}>
                    {option}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            ) : (
              <Input
                id={id}
                ref={field.ref}
                name={field.name}
                type={setting.secret ? "password" : "text"}
                inputMode={setting.type === "INTEGER" ? "numeric" : undefined}
                autoComplete={setting.secret ? "new-password" : "off"}
                placeholder={setting.secret && stored ? "••••••••  (stored)" : undefined}
                value={value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                aria-invalid={fieldState.invalid || undefined}
                aria-describedby={describedBy}
              />
            )}
            {setting.description || secretHint ? (
              <FieldDescription id={descriptionId}>
                {[setting.description, secretHint].filter(Boolean).join(" ")}
              </FieldDescription>
            ) : null}
            {setting.secret && stored && !setting.required ? (
              <Controller
                control={control}
                name={`clearSecrets.${setting.name}`}
                render={({ field: clear }) => (
                  <label className="flex items-center gap-2 text-sm">
                    <Checkbox
                      checked={clear.value === true}
                      onCheckedChange={(checked) => {
                        clear.onChange(checked === true);
                      }}
                    />
                    Remove the stored {setting.label.toLowerCase()}
                  </label>
                )}
              />
            ) : null}
            <FieldError id={`${id}-error`} errors={[fieldState.error]} />
          </Field>
        );
      }}
    />
  );
}
