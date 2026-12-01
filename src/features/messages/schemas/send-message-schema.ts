import { z } from "zod";

import { emailSchema } from "@/lib/auth/session-schema";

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

export const sendMessageSchema = z.object({
  template: z.string().min(1, "Choose a template."),
  to: emailSchema,
  data: z.string().refine(isJsonObject, "Enter a JSON object."),
  idempotencyKey: z.string().trim().max(255, "Use at most 255 characters."),
});

export type SendMessageValues = z.infer<typeof sendMessageSchema>;

export function parseData(text: string): Record<string, unknown> {
  return text.trim() ? (JSON.parse(text) as Record<string, unknown>) : {};
}
