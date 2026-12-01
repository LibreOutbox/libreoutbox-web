"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { SelectField } from "@/components/form/select-field";
import { NewTabLink } from "@/components/new-tab-link";
import { FieldGroup } from "@/components/ui/field";
import { useTemplates } from "@/features/templates/api/templates";
import { useRefetchOnFocus } from "@/hooks/use-refetch-on-focus";

import { useFormSync } from "@/features/sequences/hooks/use-form-sync";
import { sendEmailSchema, type SendEmailValues } from "@/features/sequences/schemas/step-schemas";
import { isNullish } from "@/lib/nullish";
import type { StepFormProps } from "./types";

export function SendEmailStepForm({ config, onChange }: StepFormProps<"SEND_EMAIL">) {
  const { data: templates, mutate: refreshTemplates } = useTemplates({ page: 0, size: 100 });
  const form = useForm<SendEmailValues>({
    resolver: zodResolver(sendEmailSchema),
    mode: "onChange",
    defaultValues: { template: config.template },
  });
  const known = (templates?.items ?? []).map((template) => ({
    value: template.key,
    label: `${template.name} (${template.key})${isNullish(template.publishedRevision) ? " · not published" : ""}`,
  }));
  const options =
    config.template && !known.some((option) => option.value === config.template)
      ? [{ value: config.template, label: config.template }, ...known]
      : known;

  useFormSync(form, (values) => {
    onChange({ type: "SEND_EMAIL", template: values.template });
  });
  useRefetchOnFocus(refreshTemplates);

  return (
    <FieldGroup>
      <SelectField
        control={form.control}
        name="template"
        label="Template"
        placeholder="Choose a template"
        options={options}
        description={<NewTabLink href="/templates">Create a template</NewTabLink>}
      />
    </FieldGroup>
  );
}
