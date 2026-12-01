import type { Schema } from "@/lib/api/openapi";

/**
 * Previews render either for an existing contact (`contactId`, filled by the server exactly like a
 * real send) or for this sample contact. Its fields match the sample the variables endpoint
 * describes, so every listed `contact.*` path renders.
 */
export const SAMPLE_CONTACT = {
  id: "00000000-0000-0000-0000-000000000000",
  email: "ada@example.com",
  externalId: "sample-1",
  subscribed: true,
  status: "ACTIVE",
  attributes: {},
} as const;

export type PreviewInput = { contactId: string | null; data: Record<string, unknown> };

/** `POST /templates/{id}/preview` body: a contact id and a sample contact cannot be combined. */
export function previewRequest(input: PreviewInput): Schema<"PreviewTemplateRequest"> {
  return input.contactId
    ? { contactId: input.contactId, data: input.data }
    : { contact: { ...SAMPLE_CONTACT }, data: input.data };
}

/** `POST /templates/{id}/test` body, rendered with the same contact and data as the preview. */
export function testSendRequest(to: string, input: PreviewInput): Schema<"TestTemplateRequest"> {
  return { to, ...previewRequest(input) };
}

/** `PUT /templates/{id}/preview-context` body: omitting the contact selects the sample contact. */
export function previewContextRequest(
  input: PreviewInput,
): Schema<"UpdateTemplatePreviewContextRequest"> {
  return input.contactId ? { contactId: input.contactId, data: input.data } : { data: input.data };
}

/** Identity of a preview context, to tell whether it still differs from the stored one. */
export function previewContextKey(input: PreviewInput): string {
  return JSON.stringify([input.contactId, input.data]);
}
