"use client";

import { asPredicate } from "@/lib/predicates/parse";
import { zodResolver } from "@hookform/resolvers/zod";
import { Rocket } from "lucide-react";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { FormRootError } from "@/components/form/form-root-error";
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
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Skeleton } from "@/components/ui/skeleton";
import { useAudience, useAudienceEstimate } from "@/features/audiences/api/audiences";
import { getErrorMessage, isApiError } from "@/lib/api/errors";
import { formatNumber } from "@/lib/format";

import { launchCampaign, type Campaign } from "../api/campaigns";
import { createLaunchSchema, type LaunchValues } from "../schemas/campaign-schema";

type CampaignLaunchDialogProps = {
  campaign: Campaign;
  disabled?: boolean;
  onLaunched: (campaign: Campaign) => void;
};

/**
 * Launch with a typed confirmation of the current recipient estimate. The server re-checks the count
 * (`PRECONDITION_FAILED` when the audience changed), so nobody sends to an unexpected audience.
 */
export function CampaignLaunchDialog({
  campaign,
  disabled,
  onLaunched,
}: CampaignLaunchDialogProps) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" disabled={disabled}>
          <Rocket data-icon="inline-start" aria-hidden />
          Launch
        </Button>
      </DialogTrigger>
      <DialogContent>
        {open ? (
          <LaunchForm
            campaign={campaign}
            onCancel={() => {
              setOpen(false);
            }}
            onLaunched={(launched) => {
              setOpen(false);
              onLaunched(launched);
            }}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function LaunchForm({
  campaign,
  onCancel,
  onLaunched,
}: {
  campaign: Campaign;
  onCancel: () => void;
  onLaunched: (campaign: Campaign) => void;
}) {
  const { data: audience } = useAudience(campaign.audienceId);
  const {
    data: estimate,
    error,
    mutate,
  } = useAudienceEstimate(audience ? asPredicate(audience.definition) : null);
  const [notice, setNotice] = useState<string | null>(null);

  return (
    <>
      <DialogHeader>
        <DialogTitle>Launch “{campaign.name}”</DialogTitle>
        <DialogDescription>
          Sending cannot be undone. You can pause or cancel while it is in progress.
        </DialogDescription>
      </DialogHeader>
      {notice ? (
        <Alert>
          <AlertTitle>Audience changed</AlertTitle>
          <AlertDescription>{notice}</AlertDescription>
        </Alert>
      ) : null}
      {error ? (
        <FormRootError message={getErrorMessage(error)} />
      ) : !estimate || !audience ? (
        <Skeleton className="h-40" />
      ) : estimate.eligible === 0 ? (
        <Alert variant="destructive">
          <AlertTitle>Nobody to send to</AlertTitle>
          <AlertDescription>
            The audience “{audience.name}” has no eligible contacts right now.
          </AlertDescription>
        </Alert>
      ) : (
        <ConfirmLaunch
          key={estimate.eligible}
          campaign={campaign}
          audienceName={audience.name}
          eligible={estimate.eligible}
          excluded={estimate.excludedUnsubscribed + estimate.excludedSuppressed}
          onCancel={onCancel}
          onLaunched={onLaunched}
          onEstimateChanged={() => {
            setNotice(
              "The number of recipients changed since the estimate. Check the new count and confirm again.",
            );
            void mutate();
          }}
        />
      )}
    </>
  );
}

type ConfirmLaunchProps = {
  campaign: Campaign;
  audienceName: string;
  eligible: number;
  excluded: number;
  onCancel: () => void;
  onLaunched: (campaign: Campaign) => void;
  onEstimateChanged: () => void;
};

function ConfirmLaunch({
  campaign,
  audienceName,
  eligible,
  excluded,
  onCancel,
  onLaunched,
  onEstimateChanged,
}: ConfirmLaunchProps) {
  const form = useForm<LaunchValues>({
    resolver: zodResolver(createLaunchSchema(eligible)),
    defaultValues: { confirmCount: "", schedule: "now", scheduledAt: "" },
  });
  const schedule = useWatch({ control: form.control, name: "schedule" });

  async function submit(values: LaunchValues) {
    try {
      const launched = await launchCampaign(campaign.id, {
        expectedRecipients: eligible,
        ...(values.schedule === "later"
          ? { scheduledAt: new Date(values.scheduledAt).toISOString() }
          : {}),
      });
      toast.success(values.schedule === "later" ? "Campaign scheduled" : "Campaign is sending");
      onLaunched(launched);
    } catch (error) {
      if (isApiError(error, "PRECONDITION_FAILED")) {
        form.resetField("confirmCount");
        onEstimateChanged();

        return;
      }

      form.setError("root.server", { type: "server", message: getErrorMessage(error) });
    }
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(submit)}>
      <div className="space-y-4 py-2">
        <div className="rounded-lg border bg-muted/30 p-4">
          <p className="text-sm text-muted-foreground">Audience “{audienceName}”</p>
          <p className="font-mono text-3xl font-semibold tabular-nums">{formatNumber(eligible)}</p>
          <p className="text-xs text-muted-foreground">
            eligible recipients · {formatNumber(excluded)} excluded (unsubscribed or suppressed)
          </p>
        </div>
        <FieldGroup>
          <TextField
            control={form.control}
            name="confirmCount"
            label={`Type ${eligible} to confirm the recipient count`}
            inputMode="numeric"
            autoComplete="off"
          />
          <div className="space-y-2">
            <label htmlFor="launch-schedule" className="text-sm font-medium">
              When
            </label>
            <NativeSelect id="launch-schedule" className="w-full" {...form.register("schedule")}>
              <NativeSelectOption value="now">Send now</NativeSelectOption>
              <NativeSelectOption value="later">Schedule for later</NativeSelectOption>
            </NativeSelect>
          </div>
          {schedule === "later" ? (
            <TextField
              control={form.control}
              name="scheduledAt"
              label="Send at (your local time)"
              type="datetime-local"
            />
          ) : null}
          <FormRootError message={form.formState.errors.root?.server?.message} />
        </FieldGroup>
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <SubmitButton pending={form.formState.isSubmitting}>
          {schedule === "later"
            ? "Schedule campaign"
            : `Send to ${formatNumber(eligible)} recipients`}
        </SubmitButton>
      </DialogFooter>
    </form>
  );
}
