"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { FormRootError } from "@/components/form/form-root-error";
import { SelectField } from "@/components/form/select-field";
import { SubmitButton } from "@/components/form/submit-button";
import { TextField } from "@/components/form/text-field";
import { InfoTip } from "@/components/info-tip";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { FieldGroup, FieldLegend, FieldSet } from "@/components/ui/field";
import { applyServerFieldErrors } from "@/lib/api/form-errors";

import type { Provider, ProviderType } from "../api/providers";
import {
  providerFormSchema,
  knownProviderFields,
  toProviderFormValues,
  type ProviderFormValues,
} from "../lib/provider-settings";
import { providerMetadata } from "./provider-metadata";
import { ProviderSettingField } from "./provider-setting-field";

type ProviderFormProps = {
  providerType: ProviderType;
  provider?: Provider;
  onSubmit: (values: ProviderFormValues) => Promise<void>;
  onCancel: () => void;
};

/** Generic provider form: common sender fields plus the provider's own setting fields. */
export function ProviderForm({ providerType, provider, onSubmit, onCancel }: ProviderFormProps) {
  const form = useForm<ProviderFormValues>({
    resolver: zodResolver(providerFormSchema(providerType, provider)),
    defaultValues: toProviderFormValues(providerType, provider),
  });

  async function submit(values: ProviderFormValues) {
    try {
      await onSubmit(values);
    } catch (error) {
      applyServerFieldErrors(error, form.setError, knownProviderFields(providerType));
    }
  }

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.stopPropagation();
        void form.handleSubmit(submit)(event);
      }}
    >
      <FieldGroup className="max-h-[65vh] overflow-y-auto py-4 pr-1">
        <TextField
          control={form.control}
          name="name"
          label="Name"
          placeholder={`${providerType.displayName} production`}
          autoFocus
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            control={form.control}
            name="fromEmail"
            label="From email"
            type="email"
            placeholder="hello@example.com"
          />
          <TextField
            control={form.control}
            name="fromName"
            label="From name (optional)"
            placeholder="Example"
          />
        </div>
        <TextField control={form.control} name="replyTo" label="Reply-to (optional)" type="email" />
        <TextField
          control={form.control}
          name="maxSendsPerSecond"
          label="Rate limit (emails per second, optional)"
          info={<InfoTip term="providerRateLimit" label="About rate limits" />}
          inputMode="numeric"
          placeholder="Default"
        />
        {providerType.engagementFeedback ? (
          <SelectField
            control={form.control}
            name="trackingSource"
            label="Open and click tracking"
            options={[
              { value: "LIBREOUTBOX", label: "LibreOutbox tracks opens and clicks" },
              {
                value: "PROVIDER",
                label: `${providerType.displayName} tracks them (from its webhook events)`,
              },
            ]}
            info={
              <InfoTip label="About tracking">
                {providerMetadata(providerType.type).trackingHint ?? (
                  <>
                    If LibreOutbox tracks, turn off {providerType.displayName}&apos;s own open and
                    click tracking to avoid a second pixel and double-redirected links. If{" "}
                    {providerType.displayName} tracks, LibreOutbox records the opens and clicks from
                    its webhook events, so set up the feedback webhook.
                  </>
                )}
              </InfoTip>
            }
          />
        ) : null}
        {providerType.settings.length > 0 ? (
          <FieldSet>
            <FieldLegend variant="label">{providerType.displayName} settings</FieldLegend>
            <FieldGroup>
              {providerType.settings.map((setting) => (
                <ProviderSettingField
                  key={setting.name}
                  control={form.control}
                  setting={setting}
                  stored={Boolean(provider?.configuredSecrets.includes(setting.name))}
                  options={providerMetadata(providerType.type).options?.[setting.name]}
                />
              ))}
            </FieldGroup>
          </FieldSet>
        ) : null}
        <FormRootError message={form.formState.errors.root?.server?.message} />
      </FieldGroup>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <SubmitButton pending={form.formState.isSubmitting}>
          {provider ? "Save changes" : "Create provider"}
        </SubmitButton>
      </DialogFooter>
    </form>
  );
}
