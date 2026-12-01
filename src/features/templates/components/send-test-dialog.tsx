"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { Send } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { FormRootError } from "@/components/form/form-root-error";
import { SubmitButton } from "@/components/form/submit-button";
import { TextField } from "@/components/form/text-field";
import { InfoTip } from "@/components/info-tip";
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
import { emailSchema } from "@/lib/auth/session-schema";

import { sendTemplateTest } from "../api/templates";
import { testSendRequest, type PreviewInput } from "../lib/preview-context";

const testSchema = z.object({ to: emailSchema });

type SendTestDialogProps = {
  templateId: string;
  /** The preview contact and data; null while the preview data is invalid. */
  input: PreviewInput | null;
  defaultTo: string;
  disabled?: boolean;
  /** Called before sending so the latest edits are saved (test sends render the saved draft). */
  beforeSend?: () => Promise<void>;
};

export function SendTestDialog({
  templateId,
  input,
  defaultTo,
  disabled,
  beforeSend,
}: SendTestDialogProps) {
  const [open, setOpen] = useState(false);
  const form = useForm<z.infer<typeof testSchema>>({
    resolver: zodResolver(testSchema),
    defaultValues: { to: defaultTo },
  });

  async function submit(values: z.infer<typeof testSchema>) {
    try {
      await beforeSend?.();
      const result = await sendTemplateTest(
        templateId,
        testSendRequest(values.to, input ?? { contactId: null, data: {} }),
      );

      if (result.success) {
        toast.success(`Test email sent to ${values.to}`);
        setOpen(false);
      } else {
        form.setError("root.server", {
          type: result.errorCode ?? "FAILED",
          message: result.message,
        });
      }
    } catch (error) {
      applyServerFieldErrors(error, form.setError, ["to"]);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" type="button" disabled={disabled} aria-label="Send test">
          <Send data-icon="inline-start" aria-hidden />
          <span className="max-sm:sr-only">Send test</span>
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form
          noValidate
          onSubmit={(event) => {
            event.stopPropagation();
            void form.handleSubmit(submit)(event);
          }}
        >
          <DialogHeader>
            <DialogTitle>Send a test email</DialogTitle>
            <DialogDescription>
              Sends the saved draft, rendered with the preview contact and data.{" "}
              <InfoTip term="testSend" label="About test sends" />
            </DialogDescription>
          </DialogHeader>
          <FieldGroup className="py-4">
            <TextField
              control={form.control}
              name="to"
              label="Send to"
              type="email"
              autoComplete="email"
            />
            {input === null ? (
              <p className="text-sm text-destructive">
                The preview data is invalid. The test uses empty data.
              </p>
            ) : null}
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
