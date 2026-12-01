import { z } from "zod";

import { EVENT_NAME } from "@/lib/key-format";
import { keySchema } from "@/lib/resource-key";

import type { TrackEventInput } from "../api/events";

/** Prefixes the server reserves for its own lifecycle events. */
export const RESERVED_EVENT_PREFIXES = ["email.", "contact.", "system."] as const;

export const eventNameSchema = keySchema(EVENT_NAME, "Event name is required.").refine(
  (name) => !RESERVED_EVENT_PREFIXES.some((prefix) => name.startsWith(prefix)),
  "Names starting with email., contact. or system. are reserved.",
);

function isJsonObject(text: string) {
  if (!text.trim()) {
    return true;
  }

  try {
    const parsed = JSON.parse(text) as unknown;

    return typeof parsed === "object" && parsed !== null && !Array.isArray(parsed);
  } catch {
    return false;
  }
}

export const trackEventSchema = z
  .object({
    name: eventNameSchema,
    contactBy: z.enum(["email", "externalId", "id"]),
    contactValue: z.string().trim().min(1, "Identify the contact."),
    eventId: z.string().trim().max(255, "Use at most 255 characters."),
    correlationKey: z.string().trim().max(255, "Use at most 255 characters."),
    data: z.string().refine(isJsonObject, "Enter a JSON object."),
  })
  .superRefine((values, context) => {
    if (values.contactBy === "email" && !z.email().safeParse(values.contactValue).success) {
      context.addIssue({
        code: "custom",
        path: ["contactValue"],
        message: "Enter a valid email address.",
      });
    }
  });

export type TrackEventValues = z.infer<typeof trackEventSchema>;

export function toTrackEventInput(values: TrackEventValues): TrackEventInput {
  const contact =
    values.contactBy === "email"
      ? { email: values.contactValue }
      : values.contactBy === "externalId"
        ? { externalId: values.contactValue }
        : { id: values.contactValue };

  return {
    name: values.name,
    contact,
    data: values.data.trim() ? (JSON.parse(values.data) as Record<string, unknown>) : {},
    ...(values.eventId ? { eventId: values.eventId } : {}),
    ...(values.correlationKey ? { correlationKey: values.correlationKey } : {}),
  };
}
