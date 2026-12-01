"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { useSWRConfig } from "swr";

import { FormRootError } from "@/components/form/form-root-error";
import { InfoTip } from "@/components/info-tip";
import { SelectField } from "@/components/form/select-field";
import { SubmitButton } from "@/components/form/submit-button";
import { TextField } from "@/components/form/text-field";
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
import { applyServerFieldErrors } from "@/lib/api/form-errors";
import { setWorkspaceId } from "@/lib/api/workspace-store";
import { SESSION_KEY } from "@/lib/auth/use-session";

import { createWorkspace } from "@/features/workspaces/api/workspaces";
import { browserTimezone, timezoneOptions } from "@/lib/timezones";

import {
  createWorkspaceSchema,
  type CreateWorkspaceValues,
} from "../schemas/create-workspace-schema";

export function CreateWorkspaceDialog({ trigger }: { trigger: ReactNode }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const { mutate } = useSWRConfig();
  const timezones = timezoneOptions();
  const form = useForm<CreateWorkspaceValues>({
    resolver: zodResolver(createWorkspaceSchema),
    defaultValues: { name: "", timezone: browserTimezone() },
  });

  async function submit(values: CreateWorkspaceValues) {
    try {
      const workspace = await createWorkspace(values);
      await mutate(SESSION_KEY);
      setWorkspaceId(workspace.id);
      toast.success(`Workspace "${workspace.name}" created`);
      setOpen(false);
      form.reset();
      router.push("/");
    } catch (error) {
      applyServerFieldErrors(error, form.setError, ["name", "timezone"]);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <form noValidate onSubmit={form.handleSubmit(submit)}>
          <DialogHeader>
            <DialogTitle>Create workspace</DialogTitle>
            <DialogDescription>
              Keeps contacts, templates and sending separate. You become the owner.
            </DialogDescription>
          </DialogHeader>
          <FieldGroup className="py-4">
            <TextField
              control={form.control}
              name="name"
              label="Name"
              placeholder="Acme Inc."
              autoFocus
            />
            <SelectField
              control={form.control}
              name="timezone"
              label="Timezone"
              options={timezones}
              info={<InfoTip term="timezone" label="About the timezone" />}
            />
            <FormRootError message={form.formState.errors.root?.server?.message} />
          </FieldGroup>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setOpen(false);
              }}
            >
              Cancel
            </Button>
            <SubmitButton pending={form.formState.isSubmitting}>Create workspace</SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
