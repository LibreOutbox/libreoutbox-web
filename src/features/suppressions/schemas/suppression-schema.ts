import { z } from "zod";

import { emailSchema } from "@/lib/auth/session-schema";

import { SUPPRESSION_REASONS } from "../api/suppressions";

export const suppressionSchema = z.object({
  email: emailSchema,
  reason: z.enum(SUPPRESSION_REASONS),
});

export type SuppressionValues = z.infer<typeof suppressionSchema>;
