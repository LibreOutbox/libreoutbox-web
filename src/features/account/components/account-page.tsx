"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { useSWRConfig } from "swr";

import { FormRootError } from "@/components/form/form-root-error";
import { SubmitButton } from "@/components/form/submit-button";
import { TextField } from "@/components/form/text-field";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldGroup } from "@/components/ui/field";
import { Skeleton } from "@/components/ui/skeleton";
import { isApiError } from "@/lib/api/errors";
import { applyServerFieldErrors } from "@/lib/api/form-errors";
import { PASSWORD_MIN_LENGTH, type Me } from "@/lib/auth/session-schema";
import { SESSION_KEY, useSession } from "@/lib/auth/use-session";

import { changePassword, updateProfile } from "../api/account";
import {
  changePasswordSchema,
  profileSchema,
  type ChangePasswordValues,
  type ProfileValues,
} from "../schemas/account-schemas";

export function AccountPage() {
  const { data: me } = useSession();

  return (
    <>
      <PageHeader title="Account" description="Applies to every workspace." />
      {me ? (
        <div className="grid max-w-2xl gap-6">
          <ProfileCard key={me.user.id} me={me} />
          <PasswordCard />
        </div>
      ) : (
        <Skeleton className="h-64 max-w-2xl" />
      )}
    </>
  );
}

function ProfileCard({ me }: { me: Me }) {
  const { mutate } = useSWRConfig();
  const form = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { displayName: me.user.displayName },
  });

  async function save(values: ProfileValues) {
    try {
      const updated = await updateProfile(values);
      await mutate(SESSION_KEY, updated, { revalidate: false });
      form.reset({ displayName: updated.user.displayName });
      toast.success("Profile updated");
    } catch (error) {
      applyServerFieldErrors(error, form.setError, ["displayName"]);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Profile</CardTitle>
        <CardDescription>Signed in as {me.user.email}.</CardDescription>
      </CardHeader>
      <CardContent>
        <form noValidate onSubmit={form.handleSubmit(save)}>
          <FieldGroup>
            <TextField
              control={form.control}
              name="displayName"
              label="Display name"
              autoComplete="name"
            />
            <FormRootError message={form.formState.errors.root?.server?.message} />
            <div>
              <SubmitButton
                pending={form.formState.isSubmitting}
                disabled={!form.formState.isDirty}
              >
                Save profile
              </SubmitButton>
            </div>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}

function PasswordCard() {
  const form = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });

  async function save(values: ChangePasswordValues) {
    try {
      await changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      form.reset();
      toast.success("Password changed. Other sessions were signed out.");
    } catch (error) {
      if (
        isApiError(error) &&
        (error.status === 401 || error.status === 403) &&
        error.fieldErrors.length === 0
      ) {
        form.setError("currentPassword", {
          type: "server",
          message: "The current password is incorrect.",
        });

        return;
      }

      applyServerFieldErrors(error, form.setError, ["currentPassword", "newPassword"]);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Change password</CardTitle>
        <CardDescription>All your other sessions are signed out after the change.</CardDescription>
      </CardHeader>
      <CardContent>
        <form noValidate onSubmit={form.handleSubmit(save)}>
          <FieldGroup>
            <TextField
              control={form.control}
              name="currentPassword"
              label="Current password"
              type="password"
              autoComplete="current-password"
            />
            <TextField
              control={form.control}
              name="newPassword"
              label="New password"
              type="password"
              autoComplete="new-password"
              description={`At least ${PASSWORD_MIN_LENGTH} characters.`}
              hideDescriptionOnError
            />
            <TextField
              control={form.control}
              name="confirmPassword"
              label="Confirm new password"
              type="password"
              autoComplete="new-password"
            />
            <FormRootError message={form.formState.errors.root?.server?.message} />
            <div>
              <SubmitButton pending={form.formState.isSubmitting}>Change password</SubmitButton>
            </div>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}
