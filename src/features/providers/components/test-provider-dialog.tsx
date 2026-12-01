"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { FormRootError } from "@/components/form/form-root-error";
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
import { emailSchema } from "@/lib/auth/session-schema";

import { PROVIDERS_PATH, testProvider, type Provider } from "../api/providers";

const schema = z.object({ to: emailSchema });

export function TestProviderDialog({
  provider,
  defaultTo,
}: {
  provider: Provider;
  defaultTo: string;
}) {
  const [open, setOpen] = useState(false);
  const revalidate = useRevalidate();
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { to: defaultTo },
  });

  async function submit(values: z.infer<typeof schema>) {
    try {
      const result = await testProvider(provider.id, values.to);
      await revalidate(PROVIDERS_PATH);

      if (result.success) {
        toast.success(`Test email sent to ${values.to}`);
        setOpen(false);
      } else {
        form.setError("root.server", {
          type: "server",
          message:
            result.errorCode === "SUPPRESSED_ADDRESS"
              ? "This address is suppressed in this workspace, so no test email was sent."
              : `The provider rejected the test: ${result.message}`,
        });
      }
    } catch (error) {
      await revalidate(PROVIDERS_PATH);
      applyServerFieldErrors(error, form.setError, ["to"]);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);

        if (next) {
          form.reset({ to: form.getValues("to") || defaultTo });
        }
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          Send test
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form noValidate onSubmit={form.handleSubmit(submit)}>
          <DialogHeader>
            <DialogTitle>Test “{provider.name}”</DialogTitle>
            <DialogDescription>Sends a short test email through this provider.</DialogDescription>
          </DialogHeader>
          <FieldGroup className="py-4">
            <TextField control={form.control} name="to" label="Recipient" type="email" />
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
            <SubmitButton pending={form.formState.isSubmitting}>Send test</SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
