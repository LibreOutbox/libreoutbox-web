"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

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
import { FieldGroup } from "@/components/ui/field";
import { applyServerFieldErrors } from "@/lib/api/form-errors";
import { useRevalidate } from "@/lib/api/swr";

import { createSuppression, SUPPRESSIONS_PATH } from "../api/suppressions";
import { suppressionSchema, type SuppressionValues } from "../schemas/suppression-schema";

const REASON_OPTIONS = [
  { value: "MANUAL", label: "Manual" },
  { value: "HARD_BOUNCE", label: "Hard bounce" },
  { value: "SOFT_BOUNCE", label: "Repeated soft bounces" },
  { value: "COMPLAINT", label: "Spam complaint" },
];

export function AddSuppressionDialog() {
  const revalidate = useRevalidate();
  const [open, setOpen] = useState(false);
  const form = useForm<SuppressionValues>({
    resolver: zodResolver(suppressionSchema),
    defaultValues: { email: "", reason: "MANUAL" },
  });

  async function submit(values: SuppressionValues) {
    try {
      await createSuppression(values);
      await revalidate(SUPPRESSIONS_PATH);
      toast.success(`${values.email} will no longer receive email`);
      setOpen(false);
      form.reset();
    } catch (error) {
      applyServerFieldErrors(error, form.setError, ["email", "reason"]);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus data-icon="inline-start" aria-hidden />
          Suppress address
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form noValidate onSubmit={form.handleSubmit(submit)}>
          <DialogHeader>
            <DialogTitle>Suppress an address</DialogTitle>
            <DialogDescription>The address is skipped by every send.</DialogDescription>
          </DialogHeader>
          <FieldGroup className="py-4">
            <TextField
              control={form.control}
              name="email"
              label="Email"
              type="email"
              autoComplete="off"
            />
            <SelectField
              control={form.control}
              name="reason"
              label="Reason"
              options={REASON_OPTIONS}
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
            <SubmitButton pending={form.formState.isSubmitting}>Suppress</SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
