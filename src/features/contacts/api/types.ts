import { type Schema } from "@/lib/api/openapi";

export const CONTACT_STATUSES = ["ACTIVE", "BOUNCED", "COMPLAINED", "UNSUBSCRIBED"] as const;
export type ContactStatus = Schema<"ContactResponse">["status"];

export type Contact = Schema<"ContactResponse">;
export type ContactInput = Schema<"CreateContactRequest">;

/** Timeline entry from `GET /api/v1/contacts/{id}/activity`. */
export type ContactActivity = Schema<"ActivityItemResponse">;
