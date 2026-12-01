"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { FormRootError } from "@/components/form/form-root-error";
import { InfoTip } from "@/components/info-tip";
import { SubmitButton } from "@/components/form/submit-button";
import { SwitchField } from "@/components/form/switch-field";
import { TextField } from "@/components/form/text-field";
import { KeyValueFields } from "@/components/key-value-fields";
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

import { CONTACTS_PATH, createContact, updateContact } from "../api/contacts";
import type { Contact } from "../api/types";
import {
  contactFormSchema,
  toContactFormValues,
  toContactInput,
  toContactPatch,
  type ContactFormValues,
} from "../schemas/contact-schema";

type ContactFormDialogProps = {
  trigger: ReactNode;
  contact?: Contact;
  onSaved?: (contact: Contact) => void;
};

/** Create or edit a contact, including its attributes. */
export function ContactFormDialog({ trigger, contact, onSaved }: ContactFormDialogProps) {
  const revalidate = useRevalidate();
  const [open, setOpen] = useState(false);
  const form = useForm<ContactFormValues>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: toContactFormValues(contact),
  });

  function changeOpen(next: boolean) {
    setOpen(next);

    if (next) {
      form.reset(toContactFormValues(contact));
    }
  }

  async function submit(values: ContactFormValues) {
    try {
      const saved = contact
        ? await updateContact(contact.id, toContactPatch(contact, values))
        : await createContact(toContactInput(values));
      await revalidate(CONTACTS_PATH);
      toast.success(contact ? "Contact updated" : "Contact created");
      setOpen(false);
      onSaved?.(saved);
    } catch (error) {
      applyServerFieldErrors(error, form.setError, [
        "email",
        "externalId",
        "subscribed",
        "attributes",
      ]);
    }
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-2xl">
        <form noValidate onSubmit={form.handleSubmit(submit)}>
          <DialogHeader>
            <DialogTitle>{contact ? "Edit contact" : "New contact"}</DialogTitle>
            <DialogDescription>
              Attributes are available in templates as {"{{contact.attributes.name}}"}.
            </DialogDescription>
          </DialogHeader>
          <FieldGroup className="max-h-[60vh] overflow-y-auto py-4 pr-1">
            <TextField
              control={form.control}
              name="email"
              label="Email"
              type="email"
              autoComplete="off"
            />
            <TextField
              control={form.control}
              name="externalId"
              label="External ID"
              info={<InfoTip term="externalId" label="About external IDs" />}
            />
            <SwitchField
              control={form.control}
              name="subscribed"
              label="Subscribed to marketing email"
              info={<InfoTip term="subscribed" label="About marketing consent" />}
            />
            <KeyValueFields control={form.control} name="attributes" label="Attributes" />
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
              {contact ? "Save changes" : "Create contact"}
            </SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
