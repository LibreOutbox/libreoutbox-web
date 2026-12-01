"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { FormRootError } from "@/components/form/form-root-error";
import { NameKeyFields } from "@/components/form/name-key-fields";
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
import { PARTIAL_KEY } from "@/lib/key-format";

import { createPartial, PARTIALS_PATH } from "../api/partials";
import { STARTER_LAYOUT, STARTER_PARTIAL } from "../lib/partials";
import { newPartialSchema, type NewPartialValues } from "../schemas/partial-schema";

const KIND_OPTIONS = [
  { value: "PARTIAL", label: "Partial: a snippet such as a header, footer or button" },
  { value: "LAYOUT", label: "Layout: wraps a template's content ({{> @partial-block}})" },
];

export function NewPartialDialog({ label = "New partial" }: { label?: string }) {
  const revalidate = useRevalidate();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const form = useForm<NewPartialValues>({
    resolver: zodResolver(newPartialSchema),
    defaultValues: { name: "", key: "", description: "", kind: "PARTIAL" },
  });

  async function submit(values: NewPartialValues) {
    try {
      const partial = await createPartial({
        key: values.key,
        name: values.name,
        ...(values.description.trim() ? { description: values.description.trim() } : {}),
        content: values.kind === "LAYOUT" ? STARTER_LAYOUT : STARTER_PARTIAL,
      });
      await revalidate(PARTIALS_PATH);
      toast.success(values.kind === "LAYOUT" ? "Layout created" : "Partial created");
      setOpen(false);
      router.push(`/templates/partials/${partial.id}`);
    } catch (error) {
      applyServerFieldErrors(error, form.setError, ["name", "key", "description"]);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus data-icon="inline-start" aria-hidden />
          {label}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form noValidate onSubmit={form.handleSubmit(submit)}>
          <DialogHeader>
            <DialogTitle>New partial or layout</DialogTitle>
            <DialogDescription>
              Templates include it by its key, which cannot be changed later.
            </DialogDescription>
          </DialogHeader>
          <FieldGroup className="py-4">
            <NameKeyFields
              form={form}
              nameField="name"
              keyField="key"
              format={PARTIAL_KEY}
              namePlaceholder="Footer"
              keyPlaceholder="footer"
              autoFocus
              className="grid gap-4"
            />
            <SelectField control={form.control} name="kind" label="Type" options={KIND_OPTIONS} />
            <TextField
              control={form.control}
              name="description"
              label="Description"
              placeholder="Shared footer with the unsubscribe link"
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
            <SubmitButton pending={form.formState.isSubmitting}>Create and edit</SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
