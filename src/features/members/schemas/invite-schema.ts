import { z } from "zod";

import { roleSchema, emailSchema } from "@/lib/auth/session-schema";

export const inviteSchema = z.object({ email: emailSchema, role: roleSchema });

export type InviteValues = z.infer<typeof inviteSchema>;
