"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { FormRootError } from "@/components/form/form-root-error";
import { InfoTip } from "@/components/info-tip";
import { SubmitButton } from "@/components/form/submit-button";
import { TextField } from "@/components/form/text-field";
import { FieldGroup, FieldSeparator } from "@/components/ui/field";
import { isApiError } from "@/lib/api/errors";
import { applyServerFieldErrors } from "@/lib/api/form-errors";
import type { Me } from "@/lib/auth/session-schema";

import { completeSetup } from "../api/auth-mutations";
import { setupSchema, type SetupValues } from "../schemas/auth-schemas";
import { PasswordFields } from "./password-fields";
import { SetupCodeHelp } from "./setup-code-help";

type SetupFormProps = {
  onSuccess: (me: Me) => void;
  /** Called when the server reports that setup was completed meanwhile (`410 SETUP_COMPLETED`). */
  onAlreadyCompleted: () => void;
};

function browserTimezone(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return undefined;
  }
}

export function SetupForm({ onSuccess, onAlreadyCompleted }: SetupFormProps) {
  const form = useForm<SetupValues>({
    resolver: zodResolver(setupSchema),
    defaultValues: {
      setupCode: "",
      displayName: "",
      email: "",
      password: "",
      confirmPassword: "",
      workspaceName: "",
    },
  });

  async function submit({ confirmPassword: _confirm, ...values }: SetupValues) {
    try {
      onSuccess(await completeSetup({ ...values, timezone: browserTimezone() }));
    } catch (error) {
      if (isApiError(error, "SETUP_COMPLETED")) {
        onAlreadyCompleted();

        return;
      }

      if (isApiError(error, "RATE_LIMITED")) {
        form.setError("setupCode", {
          type: "RATE_LIMITED",
          message: "Too many wrong codes. Wait 15 minutes, or restart the server for a new code.",
        });

        return;
      }

      applyServerFieldErrors(error, form.setError, [
        "setupCode",
        "displayName",
        "email",
        "password",
        "workspaceName",
      ]);
    }
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(submit)}>
      <FieldGroup>
        <SetupCodeHelp />
        <TextField
          control={form.control}
          name="setupCode"
          label="Setup code"
          placeholder="XXXX-XXXX-XXXX"
          autoComplete="one-time-code"
          autoCapitalize="characters"
          spellCheck={false}
          inputClassName="font-mono tracking-wider uppercase"
          autoFocus
        />
        <FieldSeparator />
        <TextField
          control={form.control}
          name="displayName"
          label="Your name"
          autoComplete="name"
        />
        <TextField
          control={form.control}
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
        />
        <PasswordFields control={form.control} />
        <FieldSeparator />
        <TextField
          control={form.control}
          name="workspaceName"
          label="Workspace name"
          placeholder="Acme Inc."
          info={<InfoTip term="workspaceName" label="About workspaces" />}
        />
        <FormRootError message={form.formState.errors.root?.server?.message} />
        <SubmitButton
          pending={form.formState.isSubmitting}
          pendingLabel="Creating…"
          className="w-full"
        >
          Create owner account
        </SubmitButton>
      </FieldGroup>
    </form>
  );
}
