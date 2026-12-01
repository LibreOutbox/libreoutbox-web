"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Play } from "lucide-react";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { CodeEditor } from "@/components/code-editor";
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
import { applyServerFieldErrors } from "@/lib/api/form-errors";
import { useRevalidate } from "@/lib/api/swr";

import { startSequenceRun, sequencePath } from "../api/sequences";
import { startRunSchema, toStartRunInput, type StartRunValues } from "../schemas/start-run-schema";

const CONTACT_OPTIONS = [
  { value: "email", label: "Email" },
  { value: "externalId", label: "External ID" },
  { value: "id", label: "Contact ID" },
];

export function StartRunDialog({
  sequenceId,
  disabled,
}: {
  sequenceId: string;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const revalidate = useRevalidate();
  const form = useForm<StartRunValues>({
    resolver: zodResolver(startRunSchema),
    defaultValues: { contactBy: "email", contactValue: "", data: "" },
  });

  async function submit(values: StartRunValues) {
    try {
      await startSequenceRun(sequenceId, toStartRunInput(values));
      await revalidate(sequencePath(sequenceId));
      toast.success("Run started");
      setOpen(false);
      form.reset();
    } catch (error) {
      applyServerFieldErrors(error, form.setError, ["contactValue", "data"]);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button disabled={disabled}>
          <Play data-icon="inline-start" aria-hidden />
          Start run
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form noValidate onSubmit={form.handleSubmit(submit)}>
          <DialogHeader>
            <DialogTitle>Start a run</DialogTitle>
            <DialogDescription>Runs the published version for one contact.</DialogDescription>
          </DialogHeader>
          <FieldGroup className="py-4">
            <div className="grid gap-4 sm:grid-cols-[10rem_1fr]">
              <SelectField
                control={form.control}
                name="contactBy"
                label="Contact by"
                options={CONTACT_OPTIONS}
              />
              <TextField control={form.control} name="contactValue" label="Contact" />
            </div>
            <Controller
              control={form.control}
              name="data"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid || undefined}>
                  <FieldLabel>Data (JSON)</FieldLabel>
                  <CodeEditor
                    language="json"
                    label="Run data JSON"
                    value={field.value}
                    onChange={field.onChange}
                    height="120px"
                    invalid={fieldState.invalid}
                  />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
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
            <SubmitButton pending={form.formState.isSubmitting}>Start run</SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
