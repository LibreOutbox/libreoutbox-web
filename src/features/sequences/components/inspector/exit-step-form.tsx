"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { TextField } from "@/components/form/text-field";
import { FieldGroup } from "@/components/ui/field";

import { useFormSync } from "@/features/sequences/hooks/use-form-sync";
import { exitSchema, type ExitValues } from "@/features/sequences/schemas/step-schemas";
import type { StepFormProps } from "./types";

export function ExitStepForm({ config, onChange }: StepFormProps<"EXIT">) {
  const form = useForm<ExitValues>({
    resolver: zodResolver(exitSchema),
    mode: "onChange",
    defaultValues: { reason: config.reason ?? "" },
  });

  useFormSync(form, (values) => {
    onChange(values.reason ? { type: "EXIT", reason: values.reason } : { type: "EXIT" });
  });

  return (
    <FieldGroup>
      <TextField
        control={form.control}
        name="reason"
        label="Exit reason"
        placeholder="done"
        description="Recorded on the run, useful for reporting."
      />
    </FieldGroup>
  );
}
