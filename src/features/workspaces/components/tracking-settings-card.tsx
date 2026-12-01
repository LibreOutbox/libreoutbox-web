"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { FormRootError } from "@/components/form/form-root-error";
import { SubmitButton } from "@/components/form/submit-button";
import { SwitchField } from "@/components/form/switch-field";
import { InfoTip } from "@/components/info-tip";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldGroup, FieldLegend, FieldSet } from "@/components/ui/field";
import { applyServerFieldErrors } from "@/lib/api/form-errors";
import { usePermissions } from "@/lib/auth/use-current-workspace";

import { updateWorkspace, type Workspace } from "../api/workspaces";
import { trackingSettingsSchema, type TrackingSettingsValues } from "../schemas/workspace-schemas";

const TRACKING_FIELDS = [
  "tracking.marketingOpens",
  "tracking.marketingClicks",
  "tracking.transactionalOpens",
  "tracking.transactionalClicks",
] as const;

function toValues(workspace: Workspace): TrackingSettingsValues {
  return { tracking: { ...workspace.tracking } };
}

type TrackingSettingsCardProps = {
  workspace: Workspace;
  onSaved: (workspace: Workspace) => void;
};

/** Default open and click tracking per email category (applies to emails accepted afterwards). */
export function TrackingSettingsCard({ workspace, onSaved }: TrackingSettingsCardProps) {
  const { can } = usePermissions();
  const readOnly = !can("workspace:manage");
  const form = useForm<TrackingSettingsValues>({
    resolver: zodResolver(trackingSettingsSchema),
    defaultValues: toValues(workspace),
  });

  async function save(values: TrackingSettingsValues) {
    try {
      const saved = await updateWorkspace(workspace.id, { tracking: values.tracking });
      form.reset(toValues(saved));
      onSaved(saved);
      toast.success("Tracking settings saved");
    } catch (error) {
      applyServerFieldErrors(error, form.setError, TRACKING_FIELDS);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Tracking</CardTitle>
        <CardDescription>
          Whether emails record opens and clicks by default. Changes apply to emails sent
          afterwards.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form noValidate onSubmit={form.handleSubmit(save)}>
          <fieldset disabled={readOnly} className="contents">
            <FieldGroup className="max-w-xl">
              <div className="grid gap-6 sm:grid-cols-2">
                <FieldSet>
                  <FieldLegend variant="label">Marketing emails</FieldLegend>
                  <FieldGroup className="gap-3">
                    <SwitchField
                      control={form.control}
                      name="tracking.marketingOpens"
                      label="Track opens"
                      disabled={readOnly}
                      info={
                        <InfoTip label="About open tracking in marketing emails">
                          Adds an invisible image that records when the email is opened. Some mail
                          apps load images automatically, so opens are an estimate.
                        </InfoTip>
                      }
                    />
                    <SwitchField
                      control={form.control}
                      name="tracking.marketingClicks"
                      label="Track clicks"
                      disabled={readOnly}
                      info={
                        <InfoTip label="About click tracking in marketing emails">
                          Links go through a short redirect that records the click before opening
                          the destination.
                        </InfoTip>
                      }
                    />
                  </FieldGroup>
                </FieldSet>
                <FieldSet>
                  <FieldLegend variant="label">Transactional emails</FieldLegend>
                  <FieldGroup className="gap-3">
                    <SwitchField
                      control={form.control}
                      name="tracking.transactionalOpens"
                      label="Track opens"
                      disabled={readOnly}
                      info={
                        <InfoTip label="About open tracking in transactional emails">
                          Records when receipts, notifications and other transactional emails are
                          opened. A single send can turn it off.
                        </InfoTip>
                      }
                    />
                    <SwitchField
                      control={form.control}
                      name="tracking.transactionalClicks"
                      label="Track clicks"
                      disabled={readOnly}
                      info={
                        <InfoTip label="Why transactional click tracking is off by default">
                          Off by default: rewritten links can be opened by link scanners, which
                          breaks one-time links such as password resets and sign-in links. A single
                          send can turn it on.
                        </InfoTip>
                      }
                    />
                  </FieldGroup>
                </FieldSet>
              </div>
              <p className="text-xs text-muted-foreground">
                Who tracks (LibreOutbox or the email provider) is set on each provider.
              </p>
              <FormRootError message={form.formState.errors.root?.server?.message} />
              {readOnly ? (
                <p className="text-sm text-muted-foreground">
                  Only owners can change tracking settings.
                </p>
              ) : (
                <div>
                  <SubmitButton
                    pending={form.formState.isSubmitting}
                    disabled={!form.formState.isDirty}
                  >
                    Save tracking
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
