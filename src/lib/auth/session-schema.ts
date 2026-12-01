import { z } from "zod";

import { ROLES } from "./permissions";

export const roleSchema = z.enum(ROLES);

export const workspaceMembershipSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  slug: z.string(),
  role: roleSchema,
});

export const meSchema = z.object({
  user: z.object({
    id: z.string().min(1),
    email: z.string(),
    displayName: z.string(),
  }),
  workspaces: z.array(workspaceMembershipSchema),
});

export type Me = z.infer<typeof meSchema>;
export type WorkspaceMembership = z.infer<typeof workspaceMembershipSchema>;

/** Password policy from the contract (NIST SP 800-63B: length only, no composition rules). */
export const PASSWORD_MIN_LENGTH = 12;
export const PASSWORD_MAX_LENGTH = 128;

export const passwordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Use at least ${PASSWORD_MIN_LENGTH} characters.`)
  .max(PASSWORD_MAX_LENGTH, `Use at most ${PASSWORD_MAX_LENGTH} characters.`);

export const emailSchema = z
  .string()
  .trim()
  .min(1, "Email is required.")
  .pipe(z.email("Enter a valid email address."));

export const displayNameSchema = z
  .string()
  .trim()
  .min(1, "Name is required.")
  .max(100, "Use at most 100 characters.");
