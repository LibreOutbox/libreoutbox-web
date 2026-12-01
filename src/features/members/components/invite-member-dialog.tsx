"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { UserPlus } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { CopyButton } from "@/components/copy-button";
import { FormRootError } from "@/components/form/form-root-error";
import { SelectField } from "@/components/form/select-field";
import { SubmitButton } from "@/components/form/submit-button";
import { TextField } from "@/components/form/text-field";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { applyServerFieldErrors } from "@/lib/api/form-errors";
import { useRevalidate } from "@/lib/api/swr";
import { ROLE_DESCRIPTIONS, ROLE_LABELS, ROLES, type Role } from "@/lib/auth/permissions";

import { createInvitation, membersPrefix } from "../api/members";
import { inviteSchema, type InviteValues } from "../schemas/invite-schema";

/** Invites a person by email. The accept link (with its one-time token) is shown once and never stored. */
export function InviteMemberDialog({
  workspaceId,
  assignableRoles,
}: {
  workspaceId: string;
  assignableRoles: readonly Role[];
}) {
  const [open, setOpen] = useState(false);
  const [acceptUrl, setAcceptUrl] = useState<string | null>(null);
  const revalidate = useRevalidate();
  const options = ROLES.filter((role) => assignableRoles.includes(role)).map((role) => ({
    value: role,
    label: `${ROLE_LABELS[role]}: ${ROLE_DESCRIPTIONS[role]}`,
  }));
  const form = useForm<InviteValues>({
    resolver: zodResolver(inviteSchema),
    defaultValues: { email: "", role: "EDITOR" },
  });

  function changeOpen(next: boolean) {
    setOpen(next);

    if (!next) {
      // Forget the one-time link as soon as the dialog closes.
      setAcceptUrl(null);
      form.reset();
    }
  }

  async function submit(values: InviteValues) {
    try {
      const result = await createInvitation(workspaceId, values);
      setAcceptUrl(result.acceptUrl);
      await revalidate(membersPrefix(workspaceId));
      toast.success(`Invitation created for ${values.email}`);
    } catch (error) {
      applyServerFieldErrors(error, form.setError, ["email", "role"]);
    }
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger asChild>
        <Button>
          <UserPlus data-icon="inline-start" aria-hidden />
          Invite member
        </Button>
      </DialogTrigger>
      <DialogContent>
        {acceptUrl ? (
          <>
            <DialogHeader>
              <DialogTitle>Share the invitation link</DialogTitle>
              <DialogDescription>
                Send this link to the person you invited. It opens this dashboard, where they create
                an account or sign in with the invited email and join. It is shown only once.
              </DialogDescription>
            </DialogHeader>
            <Alert>
              <AlertTitle>Copy it now</AlertTitle>
              <AlertDescription>
                For security the link cannot be displayed again. Revoke and re-invite if it gets
                lost.
              </AlertDescription>
            </Alert>
            <div className="flex gap-2">
              <Input
                readOnly
                value={acceptUrl}
                aria-label="Invitation link"
                className="font-mono text-xs"
                onFocus={(event) => {
                  event.target.select();
                }}
              />
              <CopyButton value={acceptUrl} />
            </div>
            <DialogFooter>
              <Button
                onClick={() => {
                  changeOpen(false);
                }}
              >
                Done
              </Button>
            </DialogFooter>
          </>
        ) : (
          <form noValidate onSubmit={form.handleSubmit(submit)}>
            <DialogHeader>
              <DialogTitle>Invite a member</DialogTitle>
              <DialogDescription>
                You get a link to send them. They join by creating an account or signing in with
                this email address.
              </DialogDescription>
            </DialogHeader>
            <FieldGroup className="py-4">
              <TextField
                control={form.control}
                name="email"
                label="Email"
                type="email"
                autoComplete="off"
              />
              <SelectField control={form.control} name="role" label="Role" options={options} />
              <FormRootError message={form.formState.errors.root?.server?.message} />
            </FieldGroup>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  changeOpen(false);
                }}
              >
                Cancel
              </Button>
              <SubmitButton pending={form.formState.isSubmitting}>Create invitation</SubmitButton>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
