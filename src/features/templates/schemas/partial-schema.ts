import { z } from "zod";

import { PARTIAL_KEY } from "@/lib/key-format";
import { keySchema } from "@/lib/resource-key";

export const partialNameSchema = z
  .string()
  .trim()
  .min(1, "Name is required.")
  .max(100, "Use at most 100 characters.");

export const newPartialSchema = z.object({
  name: partialNameSchema,
  key: keySchema(PARTIAL_KEY),
  description: z.string().max(500, "Use at most 500 characters."),
  kind: z.enum(["PARTIAL", "LAYOUT"]),
});

export type NewPartialValues = z.infer<typeof newPartialSchema>;
