"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { FormRootError } from "@/components/form/form-root-error";
import { SubmitButton } from "@/components/form/submit-button";
import { TextField } from "@/components/form/text-field";
import { FieldGroup } from "@/components/ui/field";
import { isApiError } from "@/lib/api/errors";
import { applyServerFieldErrors } from "@/lib/api/form-errors";
import type { Me } from "@/lib/auth/session-schema";

import { login } from "../api/auth-mutations";
import { loginSchema, type LoginValues } from "../schemas/auth-schemas";

const INVALID_CREDENTIALS = "Incorrect email or password.";

export function LoginForm({
  onSuccess,
  defaultEmail = "",
}: {
  onSuccess: (me: Me) => void;
  /** Prefilled email, for example from an invitation link. */
  defaultEmail?: string;
}) {
  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: defaultEmail, password: "" },
  });

  async function submit(values: LoginValues) {
    try {
      onSuccess(await login(values));
    } catch (error) {
      form.resetField("password");

      if (isApiError(error, "UNAUTHENTICATED") || (isApiError(error) && error.status === 401)) {
        form.setError("root.server", { type: "server", message: INVALID_CREDENTIALS });

        return;
      }

      applyServerFieldErrors(error, form.setError, ["email", "password"]);
    }
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(submit)}>
      <FieldGroup>
        <TextField
          control={form.control}
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="you@example.com"
          autoFocus
        />
        <TextField
          control={form.control}
          name="password"
          label="Password"
          type="password"
          autoComplete="current-password"
        />
        <FormRootError message={form.formState.errors.root?.server?.message} />
        <SubmitButton
          pending={form.formState.isSubmitting}
          pendingLabel="Signing in…"
          className="w-full"
        >
          Sign in
        </SubmitButton>
      </FieldGroup>
    </form>
  );
}
