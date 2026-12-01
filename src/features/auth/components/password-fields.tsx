"use client";

import type { Control, FieldValues, Path } from "react-hook-form";

import { TextField } from "@/components/form/text-field";
import { PASSWORD_MIN_LENGTH } from "@/lib/auth/session-schema";

type PasswordFieldsProps<T extends FieldValues> = { control: Control<T>; label?: string };

/** New password + confirmation, shared by setup and sign-up. */
export function PasswordFields<
  T extends FieldValues & { password: string; confirmPassword: string },
>({ control, label = "Password" }: PasswordFieldsProps<T>) {
  return (
    <>
      <TextField
        control={control}
        name={"password" as Path<T>}
        label={label}
        type="password"
        autoComplete="new-password"
        description={`At least ${PASSWORD_MIN_LENGTH} characters.`}
        hideDescriptionOnError
      />
      <TextField
        control={control}
        name={"confirmPassword" as Path<T>}
        label="Confirm password"
        type="password"
        autoComplete="new-password"
      />
    </>
  );
}
