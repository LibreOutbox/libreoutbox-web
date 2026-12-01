"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { CodeEditor } from "@/components/code-editor";
import { InfoTip } from "@/components/info-tip";
import { NewTabLink } from "@/components/new-tab-link";
import { FormRootError } from "@/components/form/form-root-error";
import { SelectField } from "@/components/form/select-field";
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
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { useTemplates } from "@/features/templates/api/templates";
import { useRefetchOnFocus } from "@/hooks/use-refetch-on-focus";
import { applyServerFieldErrors } from "@/lib/api/form-errors";
import { useRevalidate } from "@/lib/api/swr";
import { isNullish } from "@/lib/nullish";

import { MESSAGES_PATH, sendMessage } from "../api/messages";
import {
  parseData,
  sendMessageSchema,
  type SendMessageValues,
} from "../schemas/send-message-schema";

/** Sends a transactional email through `POST /api/v1/messages`, the same call your application makes. */
export function SendMessageDialog({
  defaultTo = "",
  label = "Send email",
}: {
  defaultTo?: string;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const revalidate = useRevalidate();
  const { data: templates, mutate: refreshTemplates } = useTemplates(
    open ? { page: 0, size: 100 } : null,
  );
  useRefetchOnFocus(refreshTemplates, open);
  const options = (templates?.items ?? []).map((template) => ({
    value: template.key,
    label: `${template.name} (${template.key})`,
    disabled: isNullish(template.publishedRevision),
  }));
  const form = useForm<SendMessageValues>({
    resolver: zodResolver(sendMessageSchema),
    defaultValues: { template: "", to: defaultTo, data: "", idempotencyKey: "" },
  });

  async function submit(values: SendMessageValues) {
    try {
      const result = await sendMessage({
        template: values.template,
        to: { email: values.to },
        data: parseData(values.data),
        ...(values.idempotencyKey ? { idempotencyKey: values.idempotencyKey } : {}),
      });
      await revalidate(MESSAGES_PATH);
      toast.success("Email queued");
      setOpen(false);
      router.push(`/messages/${result.id}`);
    } catch (error) {
      applyServerFieldErrors(error, form.setError, ["template", "to", "data", "idempotencyKey"]);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);

        if (next) {
          form.reset({ ...form.getValues(), to: form.getValues("to") || defaultTo });
        }
      }}
    >
      <DialogTrigger asChild>
        <Button>
          <Send data-icon="inline-start" aria-hidden />
          {label}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <form noValidate onSubmit={form.handleSubmit(submit)}>
          <DialogHeader>
            <DialogTitle>Send a transactional email</DialogTitle>
            <DialogDescription>Sends the published revision of a template.</DialogDescription>
          </DialogHeader>
          <FieldGroup className="py-4">
            <SelectField
              control={form.control}
              name="template"
              label="Template"
              placeholder="Choose a published template"
              options={options}
              description={<NewTabLink href="/templates">Create a template</NewTabLink>}
            />
            <TextField
              control={form.control}
              name="to"
              label="Recipient email"
              type="email"
              description="New addresses become contacts."
            />
            <Controller
              control={form.control}
              name="data"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid || undefined}>
                  <FieldLabel>Data (JSON)</FieldLabel>
                  <CodeEditor
                    language="json"
                    label="Message data JSON"
                    value={field.value}
                    onChange={field.onChange}
                    height="120px"
                    invalid={fieldState.invalid}
                  />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            <TextField
              control={form.control}
              name="idempotencyKey"
              label="Idempotency key"
              info={<InfoTip term="idempotencyKey" label="About idempotency keys" />}
              description="Optional. Retrying with the same key never sends twice."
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
            <SubmitButton pending={form.formState.isSubmitting}>Send</SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
