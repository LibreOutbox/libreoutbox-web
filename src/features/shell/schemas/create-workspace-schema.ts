import { z } from "zod";

import { timezoneSchema } from "@/lib/timezones";

export const createWorkspaceSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Workspace name is required.")
    .max(100, "Use at most 100 characters."),
  timezone: timezoneSchema,
});

export type CreateWorkspaceValues = z.infer<typeof createWorkspaceSchema>;
