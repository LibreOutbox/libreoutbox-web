import { z } from "zod";

import { resourceKeySchema } from "@/lib/resource-key";

import { asPredicate } from "@/lib/predicates/parse";
import type { Predicate } from "@/lib/predicates/types";

import type { Audience, AudienceInput } from "../api/audiences";

export const audienceFormSchema = z.object({
  key: resourceKeySchema,
  name: z.string().trim().min(1, "Name is required.").max(100, "Use at most 100 characters."),
  description: z.string().max(1000, "Use at most 1000 characters."),
  definition: z.custom<Predicate | null>(),
  definitionValid: z.boolean().refine((valid) => valid, "Fix the highlighted conditions."),
});

export type AudienceFormValues = z.infer<typeof audienceFormSchema>;

export function toAudienceFormValues(audience?: Audience): AudienceFormValues {
  return {
    key: audience?.key ?? "",
    name: audience?.name ?? "",
    description: audience?.description ?? "",
    definition: asPredicate(audience?.definition),
    definitionValid: true,
  };
}

export function toAudienceInput(values: AudienceFormValues): AudienceInput {
  return {
    key: values.key,
    name: values.name,
    ...(values.description.trim() ? { description: values.description.trim() } : {}),
    definition: values.definition ?? {},
  };
}
