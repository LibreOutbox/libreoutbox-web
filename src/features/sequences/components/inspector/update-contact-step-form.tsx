"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { SelectField } from "@/components/form/select-field";
import { KeyValueFields } from "@/components/key-value-fields";
import { FieldGroup } from "@/components/ui/field";
import { recordToRows, rowsToRecord } from "@/lib/key-value";

import { useFormSync } from "@/features/sequences/hooks/use-form-sync";
import {
  updateContactSchema,
  type UpdateContactValues,
} from "@/features/sequences/schemas/step-schemas";
import type { StepFormProps } from "./types";

const SUBSCRIPTION_OPTIONS = [
  { value: "keep", label: "Keep as is" },
  { value: "true", label: "Subscribe" },
  { value: "false", label: "Unsubscribe" },
];

export function UpdateContactStepForm({ config, onChange }: StepFormProps<"UPDATE_CONTACT">) {
  const form = useForm<UpdateContactValues>({
    resolver: zodResolver(updateContactSchema),
    mode: "onChange",
    defaultValues: {
      attributes: recordToRows(config.attributes),
      subscribed: config.subscribed === null ? "keep" : config.subscribed ? "true" : "false",
    },
  });

  useFormSync(form, (values) => {
    const rows = updateContactSchema.shape.attributes.safeParse(values.attributes);
    onChange({
      type: "UPDATE_CONTACT",
      attributes: rows.success ? rowsToRecord(rows.data) : config.attributes,
      subscribed: values.subscribed === "keep" ? null : values.subscribed === "true",
    });
  });

  return (
    <FieldGroup>
      <KeyValueFields control={form.control} name="attributes" label="Set attributes" />
      <SelectField
        control={form.control}
        name="subscribed"
        label="Marketing subscription"
        options={SUBSCRIPTION_OPTIONS}
      />
    </FieldGroup>
  );
}
