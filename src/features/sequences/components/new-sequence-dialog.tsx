"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { FormRootError } from "@/components/form/form-root-error";
import { NameKeyFields } from "@/components/form/name-key-fields";
import { SelectField } from "@/components/form/select-field";
import { SubmitButton } from "@/components/form/submit-button";
import { TextareaField } from "@/components/form/textarea-field";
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
import { EVENT_NAME, RESOURCE_KEY, sanitizeKey } from "@/lib/key-format";
import { applyServerFieldErrors } from "@/lib/api/form-errors";
import { useRevalidate } from "@/lib/api/swr";
import { browserTimezone } from "@/lib/timezones";

import { createSequence, SEQUENCES_PATH } from "../api/sequences";
import {
  newSequenceSchema,
  toNewSequenceInput,
  type NewSequenceValues,
} from "../schemas/new-sequence-schema";

const TRIGGER_OPTIONS = [
  { value: "EVENT", label: "When an event is tracked (for example user.signed_up)" },
  { value: "MANUAL", label: "Manually, from the API or dashboard" },
  { value: "SCHEDULE", label: "On a schedule, for an audience" },
];

export function NewSequenceDialog({ label = "New sequence" }: { label?: string }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const revalidate = useRevalidate();
  const form = useForm<NewSequenceValues>({
    resolver: zodResolver(newSequenceSchema),
    defaultValues: { name: "", key: "", description: "", triggerType: "EVENT", event: "" },
  });
  const triggerType = useWatch({ control: form.control, name: "triggerType" });

  async function submit(values: NewSequenceValues) {
    try {
      const sequence = await createSequence(toNewSequenceInput(values, browserTimezone()));
      await revalidate(SEQUENCES_PATH);
      toast.success("Sequence created");
      setOpen(false);
      router.push(`/sequences/${sequence.id}`);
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
            <DialogTitle>New sequence</DialogTitle>
            <DialogDescription>
              Starts as a draft; publish it when the steps are ready.
            </DialogDescription>
          </DialogHeader>
          <FieldGroup className="py-4">
            <NameKeyFields
              form={form}
              nameField="name"
              keyField="key"
              format={RESOURCE_KEY}
              namePlaceholder="Onboarding"
              keyPlaceholder="onboarding"
              autoFocus
              className="grid gap-4"
            />
            <TextareaField control={form.control} name="description" label="Description" rows={2} />
            <SelectField
              control={form.control}
              name="triggerType"
              label="Starts"
              options={TRIGGER_OPTIONS}
            />
            {triggerType === "EVENT" ? (
              <TextField
                control={form.control}
                name="event"
                label="Event name"
                placeholder="user.signed_up"
                inputClassName="font-mono"
                autoCapitalize="none"
                spellCheck={false}
                transform={(value) => sanitizeKey(value, EVENT_NAME)}
              />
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
            <SubmitButton pending={form.formState.isSubmitting}>
              Create and open builder
            </SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
