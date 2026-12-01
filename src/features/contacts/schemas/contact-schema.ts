import { z } from "zod";

import { emailSchema } from "@/lib/auth/session-schema";
import { keyValueRowsSchema, recordToRows, rowsToRecord } from "@/lib/key-value";

import type { Contact, ContactInput } from "../api/types";

export const contactFormSchema = z.object({
  email: emailSchema,
  externalId: z.string().trim().max(255, "Use at most 255 characters."),
  subscribed: z.boolean(),
  attributes: keyValueRowsSchema,
});

export type ContactFormValues = z.infer<typeof contactFormSchema>;

export function toContactFormValues(contact?: Contact): ContactFormValues {
  return {
    email: contact?.email ?? "",
    externalId: contact?.externalId ?? "",
    subscribed: contact?.subscribed ?? false,
    attributes: recordToRows(contact?.attributes),
  };
}

export function toContactInput(values: ContactFormValues): ContactInput {
  return {
    email: values.email,
    ...(values.externalId ? { externalId: values.externalId } : {}),
    subscribed: values.subscribed,
    attributes: rowsToRecord(values.attributes),
  };
}

/**
 * PATCH body for an existing contact. Attributes merge per top-level key on the server, so keys
 * the user removed are sent as `null`; an emptied external ID is sent as `""` (removes it).
 */
export function toContactPatch(
  original: Contact,
  values: ContactFormValues,
): Partial<ContactInput> {
  const attributes: Record<string, unknown> = rowsToRecord(values.attributes);

  for (const key of Object.keys(original.attributes)) {
    if (!(key in attributes)) {
      attributes[key] = null;
    }
  }

  return {
    email: values.email,
    externalId: values.externalId,
    subscribed: values.subscribed,
    attributes,
  };
}
