"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Send } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { FormRootError } from "@/components/form/form-root-error";
import { SubmitButton } from "@/components/form/submit-button";
import { TextareaField } from "@/components/form/textarea-field";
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

import { sendCampaignTest } from "../api/campaigns";
import {
  MAX_TEST_RECIPIENTS,
  parseRecipients,
  testRecipientsSchema,
} from "../schemas/campaign-schema";

type TestInput = { emails: string };

export function CampaignTestDialog({
  campaignId,
  defaultEmail,
  disabled,
}: {
  campaignId: string;
  defaultEmail: string;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const form = useForm<TestInput>({
    resolver: zodResolver(testRecipientsSchema),
    defaultValues: { emails: defaultEmail },
  });

  async function submit(values: TestInput) {
    const emails = parseRecipients(values.emails);

    try {
      await sendCampaignTest(campaignId, emails);
      toast.success(`Test sent to ${emails.length} address${emails.length === 1 ? "" : "es"}`);
      setOpen(false);
    } catch (error) {
      applyServerFieldErrors(error, form.setError, ["emails"]);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);

        if (next) {
          form.reset({ emails: form.getValues("emails") || defaultEmail });
        }
      }}
    >
      <DialogTrigger asChild>
        <Button type="button" variant="outline" disabled={disabled}>
          <Send data-icon="inline-start" aria-hidden />
          Send test
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form noValidate onSubmit={form.handleSubmit(submit)}>
          <DialogHeader>
            <DialogTitle>Send a test</DialogTitle>
            <DialogDescription>
              Test emails use the saved campaign settings and are marked as tests.
            </DialogDescription>
          </DialogHeader>
          <FieldGroup className="py-4">
            <TextareaField
              control={form.control}
              name="emails"
              label="Recipients"
              rows={3}
              description={`Up to ${MAX_TEST_RECIPIENTS} addresses, separated by commas or new lines.`}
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
            <SubmitButton pending={form.formState.isSubmitting}>Send test</SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
