"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { FormRootError } from "@/components/form/form-root-error";
import { SubmitButton } from "@/components/form/submit-button";
import { TextField } from "@/components/form/text-field";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { isApiError } from "@/lib/api/errors";
import { applyServerFieldErrors } from "@/lib/api/form-errors";
import type { Me } from "@/lib/auth/session-schema";

import { registerWithInvitation } from "../api/auth-mutations";
import { invitationRegisterSchema, type InvitationRegisterValues } from "../schemas/auth-schemas";
import { PasswordFields } from "./password-fields";

/** Account creation for invited people: the email comes from the invitation token. */
export function InvitationRegisterForm({
  token,
  email,
  onSuccess,
}: {
  token: string;
  /** The invited email, shown read-only: the account is created for it. */
  email: string;
  onSuccess: (me: Me) => void;
}) {
  const form = useForm<InvitationRegisterValues>({
    resolver: zodResolver(invitationRegisterSchema),
    defaultValues: { displayName: "", password: "", confirmPassword: "" },
  });

  async function submit({ confirmPassword: _confirm, ...values }: InvitationRegisterValues) {
    try {
      onSuccess(await registerWithInvitation({ token, ...values }));
    } catch (error) {
      if (isApiError(error, "CONFLICT")) {
        form.setError("root.server", {
          type: "server",
          message: "An account with this email already exists. Sign in to accept the invitation.",
        });

        return;
      }

      if (isApiError(error, "NOT_FOUND")) {
        form.setError("root.server", {
          type: "server",
          message: "This invitation is invalid, expired or has already been used.",
        });

        return;
      }

      applyServerFieldErrors(error, form.setError, ["displayName", "password"]);
    }
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(submit)}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="invitation-email">Email</FieldLabel>
          <Input
            id="invitation-email"
            type="email"
            value={email}
            readOnly
            autoComplete="username"
            aria-describedby="invitation-email-description"
            className="bg-muted/40"
          />
          <FieldDescription id="invitation-email-description">
            The invitation was sent to this address.
          </FieldDescription>
        </Field>
        <TextField
          control={form.control}
          name="displayName"
          label="Your name"
          autoComplete="name"
        />
        <PasswordFields control={form.control} />
        <FormRootError message={form.formState.errors.root?.server?.message} />
        <SubmitButton
          pending={form.formState.isSubmitting}
          pendingLabel="Creating account…"
          className="w-full"
        >
          Create account and join
        </SubmitButton>
      </FieldGroup>
    </form>
  );
}
