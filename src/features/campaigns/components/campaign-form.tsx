"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import type { ReactNode } from "react";
import { Controller, useForm } from "react-hook-form";

import { CodeEditor } from "@/components/code-editor";
import { FormRootError } from "@/components/form/form-root-error";
import { SelectField } from "@/components/form/select-field";
import { SubmitButton } from "@/components/form/submit-button";
import { TextField } from "@/components/form/text-field";
import { InfoTip } from "@/components/info-tip";
import { NewTabLink } from "@/components/new-tab-link";
import { Card, CardContent } from "@/components/ui/card";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { useAudiences } from "@/features/audiences/api/audiences";
import { useProviders } from "@/features/providers/api/providers";
import { useTemplates } from "@/features/templates/api/templates";
import { useRefetchOnFocus } from "@/hooks/use-refetch-on-focus";
import { applyServerFieldErrors } from "@/lib/api/form-errors";
import { isNullish } from "@/lib/nullish";

import type { Campaign, CampaignInput } from "../api/campaigns";
import {
  campaignFormSchema,
  toCampaignFormValues,
  toCampaignInput,
  type CampaignFormValues,
} from "../schemas/campaign-schema";

type CampaignFormProps = {
  campaign?: Campaign;
  submitLabel: string;
  readOnly?: boolean;
  onSubmit: (input: CampaignInput) => Promise<void>;
  /** Extra actions rendered next to the submit button. */
  actions?: ReactNode;
};

/** Campaign settings: marketing template, audience, sender provider, template data and throttle. */
export function CampaignForm({
  campaign,
  submitLabel,
  readOnly,
  onSubmit,
  actions,
}: CampaignFormProps) {
  const { data: templates, mutate: refreshTemplates } = useTemplates({
    page: 0,
    size: 100,
    category: "MARKETING",
  });
  const { data: audiences, mutate: refreshAudiences } = useAudiences();
  const { data: providers, mutate: refreshProviders } = useProviders();

  // Prerequisites created in another tab appear when the user comes back.
  useRefetchOnFocus(
    () => Promise.all([refreshTemplates(), refreshAudiences(), refreshProviders()]),
    !readOnly,
  );
  const form = useForm<CampaignFormValues>({
    resolver: zodResolver(campaignFormSchema),
    defaultValues: toCampaignFormValues(campaign),
  });

  // The server filters by category; the first 100 marketing templates are offered.
  const templateOptions = (templates?.items ?? []).map((template) => ({
    value: template.id,
    label: isNullish(template.publishedRevision)
      ? `${template.name} (not published)`
      : template.name,
  }));
  const audienceOptions = (audiences?.items ?? []).map((audience) => ({
    value: audience.id,
    label: audience.name,
  }));
  const providerOptions = (providers?.items ?? []).map((provider) => ({
    value: provider.id,
    label: `${provider.name} <${provider.fromEmail}>`,
  }));

  async function submit(values: CampaignFormValues) {
    try {
      await onSubmit(toCampaignInput(values));
      form.reset(values);
    } catch (error) {
      applyServerFieldErrors(error, form.setError, [
        "name",
        "templateId",
        "audienceId",
        "providerId",
        "data",
        "maxSendsPerMinute",
        "maxHardBouncePercent",
        "maxComplaintPercent",
        "minimumSubmitted",
      ]);
    }
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(submit)} className="max-w-4xl">
      <Card>
        <CardContent>
          <fieldset disabled={readOnly} className="contents">
            <FieldGroup>
              <TextField
                control={form.control}
                name="name"
                label="Campaign name"
                placeholder="November newsletter"
              />
              <div className="grid gap-4 md:grid-cols-2">
                <SelectField
                  control={form.control}
                  name="templateId"
                  label="Template"
                  placeholder="Choose a marketing template"
                  options={templateOptions}
                  description={
                    <>
                      Published marketing templates.{" "}
                      <NewTabLink href="/templates">Create a template</NewTabLink>
                    </>
                  }
                />
                <SelectField
                  control={form.control}
                  name="audienceId"
                  label="Audience"
                  placeholder="Choose an audience"
                  options={audienceOptions}
                  description={<NewTabLink href="/audiences/new">Create an audience</NewTabLink>}
                />
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <SelectField
                  control={form.control}
                  name="providerId"
                  label="Send through"
                  placeholder="Workspace default provider"
                  options={providerOptions}
                  description={<NewTabLink href="/providers">Add a provider</NewTabLink>}
                />
                <TextField
                  control={form.control}
                  name="maxSendsPerMinute"
                  label="Max sends per minute"
                  info={<InfoTip term="campaignPacing" label="About pacing" />}
                  type="number"
                  min={1}
                />
              </div>
              <fieldset className="space-y-3 rounded-md border p-3">
                <legend className="flex items-center gap-1 px-1 text-sm font-medium">
                  Guardrails <InfoTip term="guardrails" label="About guardrails" />
                </legend>
                <div className="grid gap-4 md:grid-cols-3">
                  <TextField
                    control={form.control}
                    name="maxHardBouncePercent"
                    label="Max hard bounces (%)"
                    inputMode="decimal"
                    placeholder="Default"
                  />
                  <TextField
                    control={form.control}
                    name="maxComplaintPercent"
                    label="Max complaints (%)"
                    inputMode="decimal"
                    placeholder="Default"
                  />
                  <TextField
                    control={form.control}
                    name="minimumSubmitted"
                    label="Check after (emails)"
                    inputMode="numeric"
                    placeholder="Default"
                  />
                </div>
              </fieldset>
              <Controller
                control={form.control}
                name="data"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid || undefined}>
                    <FieldLabel>Template data (JSON)</FieldLabel>
                    <CodeEditor
                      language="json"
                      label="Template data JSON"
                      value={field.value}
                      onChange={field.onChange}
                      height="140px"
                      readOnly={readOnly}
                      invalid={fieldState.invalid}
                    />
                    <FieldDescription>
                      Available as {"{{data.*}}"} for every recipient.
                    </FieldDescription>
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
              <FormRootError message={form.formState.errors.root?.server?.message} />
              {readOnly ? null : (
                <div className="flex flex-wrap justify-end gap-2">
                  {actions}
                  <SubmitButton pending={form.formState.isSubmitting}>{submitLabel}</SubmitButton>
                </div>
              )}
            </FieldGroup>
          </fieldset>
        </CardContent>
      </Card>
    </form>
  );
}
