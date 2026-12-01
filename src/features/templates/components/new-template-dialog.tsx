"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { FormRootError } from "@/components/form/form-root-error";
import { SelectField } from "@/components/form/select-field";
import { SubmitButton } from "@/components/form/submit-button";
import { NameKeyFields } from "@/components/form/name-key-fields";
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

import { createTemplate, TEMPLATES_PATH } from "../api/templates";
import {
  newTemplateSchema,
  starterTemplate,
  type NewTemplateValues,
} from "../schemas/template-schema";

const CATEGORY_OPTIONS = [
  { value: "TRANSACTIONAL", label: "Transactional (receipts, password resets, notifications)" },
  { value: "MARKETING", label: "Marketing (newsletters, campaigns; needs an unsubscribe link)" },
];

export function NewTemplateDialog({ label = "New template" }: { label?: string }) {
  const revalidate = useRevalidate();
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const form = useForm<NewTemplateValues>({
    resolver: zodResolver(newTemplateSchema),
    defaultValues: { key: "", name: "", category: "TRANSACTIONAL" },
  });

  async function submit(values: NewTemplateValues) {
    try {
      const template = await createTemplate(starterTemplate(values));
      await revalidate(TEMPLATES_PATH);
      toast.success("Template created");
      setOpen(false);
      router.push(`/templates/${template.id}`);
    } catch (error) {
      applyServerFieldErrors(error, form.setError, ["key", "name", "category"]);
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
            <DialogTitle>New template</DialogTitle>
            <DialogDescription>Starts as a draft with a short example.</DialogDescription>
          </DialogHeader>
          <FieldGroup className="py-4">
            <NameKeyFields
              form={form}
              nameField="name"
              keyField="key"
              format={RESOURCE_KEY}
              namePlaceholder="Welcome email"
              keyPlaceholder="welcome-email"
              autoFocus
              className="grid gap-4"
            />
            <SelectField
              control={form.control}
              name="category"
              label="Category"
              options={CATEGORY_OPTIONS}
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
