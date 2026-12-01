"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { FormRootError } from "@/components/form/form-root-error";
import { NameKeyFields } from "@/components/form/name-key-fields";
import { InfoTip } from "@/components/info-tip";
import { SubmitButton } from "@/components/form/submit-button";
import { TextField } from "@/components/form/text-field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { FieldGroup } from "@/components/ui/field";
import { applyServerFieldErrors } from "@/lib/api/form-errors";
import { useRevalidate } from "@/lib/api/swr";
import { RESOURCE_KEY } from "@/lib/key-format";

import {
  createWebhookEndpoint,
  updateWebhookEndpoint,
  WEBHOOKS_PATH,
  type WebhookEndpoint,
} from "../api/webhooks";
import {
  toWebhookFormValues,
  toWebhookInput,
  webhookFormSchema,
  type WebhookFormValues,
} from "../schemas/webhook-schema";

export function WebhookFormDialog({
  trigger,
  endpoint,
}: {
  trigger: ReactNode;
  endpoint?: WebhookEndpoint;
}) {
  const [open, setOpen] = useState(false);
  const revalidate = useRevalidate();
  const form = useForm<WebhookFormValues>({
    resolver: zodResolver(webhookFormSchema),
    defaultValues: toWebhookFormValues(endpoint),
  });

  async function submit(values: WebhookFormValues) {
    try {
      const input = toWebhookInput(values);

      if (endpoint) {
        await updateWebhookEndpoint(endpoint.id, input);
      } else {
        await createWebhookEndpoint(input);
      }

      await revalidate(WEBHOOKS_PATH);
      toast.success(endpoint ? "Webhook endpoint saved" : "Webhook endpoint created");
      setOpen(false);
    } catch (error) {
      applyServerFieldErrors(error, form.setError, ["key", "name", "url", "signingSecret"]);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);

        if (next) {
          form.reset(toWebhookFormValues(endpoint));
        }
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <form noValidate onSubmit={form.handleSubmit(submit)}>
          <DialogHeader>
            <DialogTitle>{endpoint ? "Edit webhook endpoint" : "New webhook endpoint"}</DialogTitle>
            <DialogDescription>Sequence steps call it by key.</DialogDescription>
          </DialogHeader>
          <FieldGroup className="py-4">
            <NameKeyFields
              form={form}
              nameField="name"
              keyField="key"
              format={RESOURCE_KEY}
              linked={!endpoint}
              namePlaceholder="CRM"
              keyPlaceholder="crm"
            />
            <TextField
              control={form.control}
              name="url"
              label="URL"
              type="url"
              placeholder="https://crm.example.com/hooks/libreoutbox"
            />
            <TextField
              control={form.control}
              name="signingSecret"
              label="Signing secret"
              info={<InfoTip term="webhookSigning" label="About webhook signatures" />}
              type="password"
              autoComplete="new-password"
              description={endpoint ? "Leave empty to keep the current secret." : "Optional."}
            />
            <FormRootError message={form.formState.errors.root?.server?.message} />
          </FieldGroup>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setOpen(false);
              }}
            >
              Cancel
            </Button>
            <SubmitButton pending={form.formState.isSubmitting}>
              {endpoint ? "Save" : "Create endpoint"}
            </SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
