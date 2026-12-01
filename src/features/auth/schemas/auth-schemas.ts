import { z } from "zod";

import {
  displayNameSchema,
  emailSchema,
  PASSWORD_MAX_LENGTH,
  passwordSchema,
} from "@/lib/auth/session-schema";

export const loginSchema = z.object({
  email: emailSchema,
  password: z
    .string()
    .min(1, "Password is required.")
    .max(PASSWORD_MAX_LENGTH, `Use at most ${PASSWORD_MAX_LENGTH} characters.`),
});

export type LoginValues = z.infer<typeof loginSchema>;

const newPasswordFields = {
  password: passwordSchema,
  confirmPassword: z.string().min(1, "Confirm your password."),
};

function passwordsMatch(
  values: { password: string; confirmPassword: string },
  context: z.RefinementCtx,
) {
  if (values.password !== values.confirmPassword) {
    context.addIssue({
      code: "custom",
      message: "Passwords do not match.",
      path: ["confirmPassword"],
    });
  }
}

export const signupSchema = z
  .object({ displayName: displayNameSchema, email: emailSchema, ...newPasswordFields })
  .superRefine(passwordsMatch);

export type SignupValues = z.infer<typeof signupSchema>;

export const workspaceNameSchema = z
  .string()
  .trim()
  .min(1, "Workspace name is required.")
  .max(100, "Use at most 100 characters.");

/**
 * The one-time setup code from the server log (`XXXX-XXXX-XXXX`) or the configured
 * `LIBREOUTBOX_SETUP_CODE`. The server ignores case, dashes and spaces, so the form only checks that
 * something was entered.
 */
export const setupSchema = z
  .object({
    setupCode: z
      .string()
      .trim()
      .min(1, "Enter the setup code.")
      .max(64, "Use at most 64 characters."),
    displayName: displayNameSchema,
    email: emailSchema,
    ...newPasswordFields,
    workspaceName: workspaceNameSchema,
  })
  .superRefine(passwordsMatch);

export type SetupValues = z.infer<typeof setupSchema>;

export const invitationRegisterSchema = z
  .object({ displayName: displayNameSchema, ...newPasswordFields })
  .superRefine(passwordsMatch);

export type InvitationRegisterValues = z.infer<typeof invitationRegisterSchema>;
