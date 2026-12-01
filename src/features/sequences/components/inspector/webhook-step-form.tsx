"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { SelectField } from "@/components/form/select-field";
import { NewTabLink } from "@/components/new-tab-link";
import { TextField } from "@/components/form/text-field";
import { FieldGroup } from "@/components/ui/field";
import { useWebhookEndpoints } from "@/features/webhooks/api/webhooks";
import { useRefetchOnFocus } from "@/hooks/use-refetch-on-focus";
import { usePermissions } from "@/lib/auth/use-current-workspace";

import { WEBHOOK_METHODS } from "@/features/sequences/lib/definition";
import { useFormSync } from "@/features/sequences/hooks/use-form-sync";
import { webhookSchema, type WebhookValues } from "@/features/sequences/schemas/step-schemas";
import type { StepFormProps } from "./types";

const METHOD_OPTIONS = WEBHOOK_METHODS.map((method) => ({ value: method, label: method }));

export function WebhookStepForm({ config, onChange }: StepFormProps<"WEBHOOK">) {
  const { can } = usePermissions();
  const canList = can("webhooks:read");
  const { data: endpoints, mutate: refreshEndpoints } = useWebhookEndpoints(canList);
  const form = useForm<WebhookValues>({
    resolver: zodResolver(webhookSchema),
    mode: "onChange",
    defaultValues: { webhook: config.webhook, method: config.method },
  });
  const known = (endpoints?.items ?? []).map((endpoint) => ({
    value: endpoint.key,
    label: `${endpoint.name} (${endpoint.key})`,
  }));
  const options =
    config.webhook && !known.some((option) => option.value === config.webhook)
      ? [{ value: config.webhook, label: config.webhook }, ...known]
      : known;

  useRefetchOnFocus(refreshEndpoints, canList);
  useFormSync(form, (values) => {
    onChange({ type: "WEBHOOK", webhook: values.webhook, method: values.method });
  });

  return (
    <FieldGroup>
      {canList ? (
        <SelectField
          control={form.control}
          name="webhook"
          label="Endpoint"
          placeholder="Choose an endpoint"
          options={options}
          description={<NewTabLink href="/settings/webhooks">Add an endpoint</NewTabLink>}
        />
      ) : (
        <TextField
          control={form.control}
          name="webhook"
          label="Endpoint key"
          description="Ask an admin for the endpoint key."
        />
      )}
      <SelectField control={form.control} name="method" label="Method" options={METHOD_OPTIONS} />
    </FieldGroup>
  );
}
