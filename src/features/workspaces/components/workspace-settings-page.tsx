"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { useSWRConfig } from "swr";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { ErrorState } from "@/components/error-state";
import { FormRootError } from "@/components/form/form-root-error";
import { InfoTip } from "@/components/info-tip";
import { SelectField } from "@/components/form/select-field";
import { SubmitButton } from "@/components/form/submit-button";
import { TextField } from "@/components/form/text-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useProviders } from "@/features/providers/api/providers";
import { getErrorMessage } from "@/lib/api/errors";
import { applyServerFieldErrors } from "@/lib/api/form-errors";
import { useWorkspaceId } from "@/lib/api/use-workspace-id";
import { setWorkspaceId } from "@/lib/api/workspace-store";
import { usePermissions } from "@/lib/auth/use-current-workspace";
import { SESSION_KEY } from "@/lib/auth/use-session";
import { formatDate } from "@/lib/format";
import { timezoneOptions } from "@/lib/timezones";

import { deleteWorkspace, updateWorkspace, useWorkspace, type Workspace } from "../api/workspaces";
import {
  workspaceSettingsSchema,
  type WorkspaceSettingsValues,
} from "../schemas/workspace-schemas";
import { EmailLinksCard } from "./email-links-card";
import { TrackingSettingsCard } from "./tracking-settings-card";

export function WorkspaceSettingsPage() {
  const workspaceId = useWorkspaceId();
  const { data: workspace, error, mutate } = useWorkspace(workspaceId);

  if (error && !workspace) {
    return <ErrorState error={error} onRetry={() => void mutate()} />;
  }

  if (!workspace) {
    return <Skeleton className="h-80" />;
  }

  return (
    <div className="space-y-6">
      <GeneralSettingsCard
        key={workspace.id}
        workspace={workspace}
        onSaved={(saved) => void mutate(saved, { revalidate: false })}
      />
      <TrackingSettingsCard
        key={`tracking-${workspace.id}`}
        workspace={workspace}
        onSaved={(saved) => void mutate(saved, { revalidate: false })}
      />
      <EmailLinksCard
        key={`links-${workspace.id}`}
        workspace={workspace}
        onSaved={(saved) => void mutate(saved, { revalidate: false })}
      />
      <DangerZoneCard workspace={workspace} />
    </div>
  );
}

function toValues(workspace: Workspace): WorkspaceSettingsValues {
  return {
    name: workspace.name,
    timezone: workspace.timezone,
  };
}

function GeneralSettingsCard({
  workspace,
  onSaved,
}: {
  workspace: Workspace;
  onSaved: (workspace: Workspace) => void;
}) {
  const { mutate } = useSWRConfig();
  const { can } = usePermissions();
  const readOnly = !can("workspace:manage");
  const { data: providers } = useProviders();
  const form = useForm<WorkspaceSettingsValues>({
    resolver: zodResolver(workspaceSettingsSchema),
    defaultValues: toValues(workspace),
  });
  const defaultProvider = providers?.items.find((provider) => provider.default);

  async function save(values: WorkspaceSettingsValues) {
    try {
      const saved = await updateWorkspace(workspace.id, values);
      form.reset(toValues(saved));
      onSaved(saved);
      await mutate(SESSION_KEY);
      toast.success("Workspace saved");
    } catch (error) {
      applyServerFieldErrors(error, form.setError, ["name", "timezone"]);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">General</CardTitle>
        <CardDescription>
          Slug <code className="font-mono">{workspace.slug}</code> · created{" "}
          {formatDate(workspace.createdAt)}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form noValidate onSubmit={form.handleSubmit(save)}>
          <fieldset disabled={readOnly} className="contents">
            <FieldGroup className="max-w-xl">
              <TextField control={form.control} name="name" label="Workspace name" />
              <SelectField
                control={form.control}
                name="timezone"
                label="Timezone"
                options={timezoneOptions(workspace.timezone)}
                info={<InfoTip term="timezone" label="About the timezone" />}
              />
              <p className="text-sm text-muted-foreground">
                Default provider:{" "}
                <span className="font-medium text-foreground">
                  {defaultProvider
                    ? `${defaultProvider.name} <${defaultProvider.fromEmail}>`
                    : "none"}
                </span>
                {" · "}
                <Link href="/providers" className="underline">
                  change in Providers
                </Link>
              </p>
              <FormRootError message={form.formState.errors.root?.server?.message} />
              {readOnly ? (
                <p className="text-sm text-muted-foreground">
                  Only owners can change workspace settings.
                </p>
              ) : (
                <div>
                  <SubmitButton
                    pending={form.formState.isSubmitting}
                    disabled={!form.formState.isDirty}
                  >
                    Save changes
                  </SubmitButton>
                </div>
              )}
            </FieldGroup>
          </fieldset>
        </form>
      </CardContent>
    </Card>
  );
}

function DangerZoneCard({ workspace }: { workspace: Workspace }) {
  const router = useRouter();
  const { mutate } = useSWRConfig();
  const { can } = usePermissions();
  const [confirmation, setConfirmation] = useState("");

  if (!can("workspace:delete")) {
    return null;
  }

  async function remove() {
    try {
      await deleteWorkspace(workspace.id);
      setWorkspaceId(null);
      await mutate(SESSION_KEY);
      toast.success(`Workspace "${workspace.name}" deleted`);
      router.push("/");
    } catch (error) {
      toast.error(getErrorMessage(error));
      throw error;
    }
  }

  return (
    <Card className="border-destructive/40">
      <CardHeader>
        <CardTitle className="text-base text-destructive">Delete workspace</CardTitle>
        <CardDescription>
          Permanently deletes all contacts, templates, sequences, campaigns, keys and history in
          this workspace.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ConfirmDialog
          trigger={<Button variant="destructive">Delete workspace</Button>}
          title={`Delete “${workspace.name}”?`}
          description="This cannot be undone. Type the workspace name to confirm."
          confirmLabel="Delete forever"
          destructive
          onConfirm={() =>
            confirmation === workspace.name
              ? remove()
              : Promise.reject(new Error("Name does not match"))
          }
          onOpenChange={() => {
            setConfirmation("");
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="delete-workspace-confirmation">Workspace name</Label>
            <Input
              id="delete-workspace-confirmation"
              value={confirmation}
              onChange={(event) => {
                setConfirmation(event.target.value);
              }}
              autoComplete="off"
            />
            {confirmation && confirmation !== workspace.name ? (
              <p className="text-xs text-destructive">The name does not match.</p>
            ) : null}
          </div>
        </ConfirmDialog>
      </CardContent>
    </Card>
  );
}
