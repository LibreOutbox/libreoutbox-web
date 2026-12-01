"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { FormRootError } from "@/components/form/form-root-error";
import { SubmitButton } from "@/components/form/submit-button";
import { TextField } from "@/components/form/text-field";
import { FieldGroup } from "@/components/ui/field";
import { applyServerFieldErrors } from "@/lib/api/form-errors";
import type { Me } from "@/lib/auth/session-schema";

import { signUp } from "../api/auth-mutations";
import { signupSchema, type SignupValues } from "../schemas/auth-schemas";
import { PasswordFields } from "./password-fields";

export function SignupForm({ onSuccess }: { onSuccess: (me: Me) => void }) {
  const form = useForm<SignupValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: { displayName: "", email: "", password: "", confirmPassword: "" },
  });

  async function submit({ confirmPassword: _confirm, ...values }: SignupValues) {
    try {
      onSuccess(await signUp(values));
    } catch (error) {
      applyServerFieldErrors(error, form.setError, ["displayName", "email", "password"]);
    }
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(submit)}>
      <FieldGroup>
        <TextField
          control={form.control}
          name="displayName"
          label="Your name"
          autoComplete="name"
          autoFocus
        />
        <TextField
          control={form.control}
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
        />
        <PasswordFields control={form.control} />
        <FormRootError message={form.formState.errors.root?.server?.message} />
        <SubmitButton
          pending={form.formState.isSubmitting}
          pendingLabel="Creating account…"
          className="w-full"
        >
          Create account
        </SubmitButton>
      </FieldGroup>
    </form>
  );
}
