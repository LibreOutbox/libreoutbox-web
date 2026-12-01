import { z } from "zod";

import { keyFromName, RESOURCE_KEY, type KeyFormat } from "./key-format";

/** Keys of templates, audiences, sequences and webhook endpoints (`[a-z0-9][a-z0-9._-]{0,99}`). */
export const RESOURCE_KEY_PATTERN = RESOURCE_KEY.pattern;

/** A required key in the given format, validated exactly like the server. */
export function keySchema(format: KeyFormat, requiredMessage = "Key is required.") {
  return z
    .string()
    .trim()
    .min(1, requiredMessage)
    .max(format.maxLength, `Use at most ${String(format.maxLength)} characters.`)
    .regex(format.pattern, format.rule);
}

export const resourceKeySchema = keySchema(RESOURCE_KEY);

/** Suggests a key from a name: `Welcome Email!` → `welcome-email`. */
export function suggestKey(name: string): string {
  return keyFromName(name, RESOURCE_KEY);
}
