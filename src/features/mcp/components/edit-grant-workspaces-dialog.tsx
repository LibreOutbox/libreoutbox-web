"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { FormRootError } from "@/components/form/form-root-error";
import { SubmitButton } from "@/components/form/submit-button";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { applyServerFieldErrors } from "@/lib/api/form-errors";
import { useSession } from "@/lib/auth/use-session";

import { updateMyGrantWorkspaces, type OAuthGrant } from "../api/oauth";
import { withConsentFieldMessages } from "../lib/consent";
import { grantAppName, workspaceCount } from "../lib/grants";
import {
  grantWorkspacesSchema,
  type GrantWorkspacesValues,
} from "../schemas/grant-workspaces-schema";
import { WorkspaceChecklist } from "./workspace-checklist";

type EditGrantWorkspacesDialogProps = {
  grant: OAuthGrant;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: (grant: OAuthGrant) => Promise<unknown>;
};

/** Lets the user choose which of their workspaces one connection may use. */
export function EditGrantWorkspacesDialog({
  grant,
  open,
  onOpenChange,
  onSaved,
}: EditGrantWorkspacesDialogProps) {
  const { data: me } = useSession();
  const form = useForm<GrantWorkspacesValues>({
    resolver: zodResolver(grantWorkspacesSchema),
    defaultValues: { workspaceIds: grant.workspaces.map((workspace) => workspace.id) },
  });
  const options = me?.workspaces ?? [];
  const name = grantAppName(grant);

  async function save(values: GrantWorkspacesValues) {
    try {
      const saved = await updateMyGrantWorkspaces(grant.id, values.workspaceIds);
      await onSaved(saved);
      toast.success(`${name} can now use ${workspaceCount(saved.workspaces.length)}`);
      onOpenChange(false);
    } catch (error) {
      applyServerFieldErrors(withConsentFieldMessages(error), form.setError, ["workspaceIds"]);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form noValidate onSubmit={form.handleSubmit(save)} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Workspaces for {name}</DialogTitle>
            <DialogDescription>
              Choose which of your workspaces this app may use. In each one it can do at most what
              your role allows.
            </DialogDescription>
          </DialogHeader>
          <Controller
            control={form.control}
            name="workspaceIds"
            render={({ field, fieldState }) => (
              <div className="space-y-2">
                <WorkspaceChecklist
                  label="Workspaces"
                  options={options}
                  value={field.value}
                  onChange={field.onChange}
                  disabled={form.formState.isSubmitting}
                  invalid={fieldState.invalid}
                  errorId="grant-workspaces-error"
                />
                {fieldState.error ? (
                  <p id="grant-workspaces-error" className="text-sm text-destructive">
                    {fieldState.error.message}
                  </p>
                ) : null}
              </div>
            )}
          />
          <FormRootError message={form.formState.errors.root?.server?.message} />
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                onOpenChange(false);
              }}
            >
              Cancel
            </Button>
            <SubmitButton pending={form.formState.isSubmitting}>Save</SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
