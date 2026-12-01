"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Zap } from "lucide-react";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { CodeEditor } from "@/components/code-editor";
import { InfoTip } from "@/components/info-tip";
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
import { EVENT_NAME, sanitizeKey } from "@/lib/key-format";
import { useRevalidate } from "@/lib/api/swr";

import { EVENTS_PATH, trackEvent } from "../api/events";
import {
  toTrackEventInput,
  trackEventSchema,
  type TrackEventValues,
} from "../schemas/track-event-schema";

const CONTACT_OPTIONS = [
  { value: "email", label: "Email" },
  { value: "externalId", label: "External ID" },
  { value: "id", label: "Contact ID" },
];

/** Tracks an event by hand, for example to test an EVENT-triggered sequence. */
export function TrackEventDialog() {
  const [open, setOpen] = useState(false);
  const revalidate = useRevalidate();
  const form = useForm<TrackEventValues>({
    resolver: zodResolver(trackEventSchema),
    defaultValues: {
      name: "",
      contactBy: "email",
      contactValue: "",
      eventId: "",
      correlationKey: "",
      data: "",
    },
  });

  async function submit(values: TrackEventValues) {
    try {
      const result = await trackEvent(toTrackEventInput(values));
      await revalidate(EVENTS_PATH);

      if (result.duplicate) {
        toast.info("This event ID was already tracked; the event was not recorded again.");
      } else {
        toast.success(`Event "${values.name}" tracked`);
      }
      setOpen(false);
      form.reset();
    } catch (error) {
      applyServerFieldErrors(error, form.setError, ["name", "eventId", "correlationKey", "data"]);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Zap data-icon="inline-start" aria-hidden />
          Track event
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <form noValidate onSubmit={form.handleSubmit(submit)}>
          <DialogHeader>
            <DialogTitle>Track an event</DialogTitle>
            <DialogDescription>Starts and resumes sequences for the contact.</DialogDescription>
          </DialogHeader>
          <FieldGroup className="py-4">
            <TextField
              control={form.control}
              name="name"
              label="Event name"
              placeholder="order.completed"
              inputClassName="font-mono"
              autoCapitalize="none"
              spellCheck={false}
              transform={(value) => sanitizeKey(value, EVENT_NAME)}
            />
            <div className="grid gap-4 sm:grid-cols-[10rem_1fr]">
              <SelectField
                control={form.control}
                name="contactBy"
                label="Contact by"
                options={CONTACT_OPTIONS}
              />
              <TextField
                control={form.control}
                name="contactValue"
                label="Contact"
                placeholder="ada@example.com"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                control={form.control}
                name="eventId"
                label="Event ID"
                info={<InfoTip term="eventId" label="About event IDs" />}
              />
              <TextField
                control={form.control}
                name="correlationKey"
                label="Correlation key"
                info={<InfoTip term="correlationKey" label="About correlation keys" />}
              />
            </div>
            <Controller
              control={form.control}
              name="data"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid || undefined}>
                  <FieldLabel>Data (JSON)</FieldLabel>
                  <CodeEditor
                    language="json"
                    label="Event data JSON"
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
            <SubmitButton pending={form.formState.isSubmitting}>Track event</SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
