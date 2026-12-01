"use client";

import { ArrowLeft, Ban, Pause, Play, Trash2, AlertTriangle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { ErrorState } from "@/components/error-state";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getErrorMessage } from "@/lib/api/errors";
import { useRevalidate } from "@/lib/api/swr";
import { usePermissions } from "@/lib/auth/use-current-workspace";
import { useSession } from "@/lib/auth/use-session";

import {
  CAMPAIGNS_PATH,
  changeCampaignState,
  deleteCampaign,
  updateCampaign,
  useCampaign,
  type Campaign,
  type CampaignInput,
} from "../api/campaigns";
import { campaignTiming } from "../lib/campaign-timing";
import { PAUSE_REASONS } from "../lib/pause-reasons";
import { CampaignForm } from "./campaign-form";
import { CampaignLaunchDialog } from "./campaign-launch-dialog";
import { CampaignRecipientsTable } from "./campaign-recipients-table";
import { CampaignReport } from "./campaign-report";
import { CampaignTestDialog } from "./campaign-test-dialog";

export function CampaignDetail({ id }: { id: string }) {
  const router = useRouter();
  const revalidate = useRevalidate();
  const { can } = usePermissions();
  const { data: me } = useSession();
  const { data: campaign, error, mutate } = useCampaign(id);

  if (error && !campaign) {
    return <ErrorState error={error} onRetry={() => void mutate()} />;
  }

  if (!campaign) {
    return <Skeleton className="h-96" />;
  }

  const current: Campaign = campaign;

  async function apply(updated: Campaign, message: string) {
    await mutate(updated, { revalidate: false });
    await revalidate(CAMPAIGNS_PATH);
    toast.success(message);
  }

  async function save(input: CampaignInput) {
    const body = input.providerId ? input : { ...input, useDefaultProvider: true };
    await apply(await updateCampaign(current.id, body), "Campaign saved");
  }

  async function transition(action: "pause" | "resume" | "cancel", message: string) {
    try {
      await apply(await changeCampaignState(current.id, action), message);
    } catch (cause) {
      toast.error(getErrorMessage(cause));
      throw cause;
    }
  }

  async function remove() {
    try {
      await deleteCampaign(current.id);
      await revalidate(CAMPAIGNS_PATH);
      toast.success("Campaign deleted");
      router.push("/campaigns");
    } catch (cause) {
      toast.error(getErrorMessage(cause));
      throw cause;
    }
  }

  const isDraft = current.status === "DRAFT";
  const canWrite = can("campaigns:write");
  const canTest = canWrite && can("messages:send");
  const canLaunch = can("campaigns:launch");
  const cancellable =
    current.status === "SCHEDULED" || current.status === "SENDING" || current.status === "PAUSED";

  return (
    <>
      <PageHeader
        eyebrow={
          <Link href="/campaigns" className="inline-flex items-center gap-1 hover:text-foreground">
            <ArrowLeft className="size-3.5" aria-hidden /> Campaigns
          </Link>
        }
        title={
          <span className="flex items-center gap-3">
            {current.name} <StatusBadge status={current.status} />
          </span>
        }
        description={campaignTiming(current)}
        actions={
          <>
            {isDraft ? (
              <CampaignTestDialog
                campaignId={current.id}
                defaultEmail={me?.user.email ?? ""}
                disabled={!canTest}
              />
            ) : null}
            {isDraft && canLaunch ? (
              <CampaignLaunchDialog
                campaign={current}
                onLaunched={(launched) => void apply(launched, "Launched")}
              />
            ) : null}
            {current.status === "SENDING" && canLaunch ? (
              <Button
                variant="outline"
                onClick={() => void transition("pause", "Campaign paused").catch(() => undefined)}
              >
                <Pause data-icon="inline-start" aria-hidden />
                Pause
              </Button>
            ) : null}
            {current.status === "PAUSED" && canLaunch ? (
              <Button
                onClick={() => void transition("resume", "Campaign resumed").catch(() => undefined)}
              >
                <Play data-icon="inline-start" aria-hidden />
                Resume
              </Button>
            ) : null}
            {cancellable && canLaunch ? (
              <ConfirmDialog
                trigger={
                  <Button variant="outline" className="text-destructive">
                    <Ban data-icon="inline-start" aria-hidden />
                    Cancel campaign
                  </Button>
                }
                title="Cancel this campaign?"
                description="Recipients that were not sent yet will be skipped. Emails already sent cannot be recalled."
                confirmLabel="Cancel campaign"
                destructive
                onConfirm={() => transition("cancel", "Campaign cancelled")}
              />
            ) : null}
            {isDraft && canWrite ? (
              <ConfirmDialog
                trigger={
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Delete campaign"
                    title="Delete campaign"
                  >
                    <Trash2 aria-hidden />
                  </Button>
                }
                title="Delete this draft?"
                description="The draft campaign is removed. This cannot be undone."
                confirmLabel="Delete draft"
                destructive
                onConfirm={remove}
              />
            ) : null}
          </>
        }
      />
      {current.status === "PAUSED" && current.pauseReason ? (
        <Alert className="mb-6">
          <AlertTriangle aria-hidden />
          <AlertTitle>Paused: {PAUSE_REASONS[current.pauseReason].title}</AlertTitle>
          <AlertDescription>{PAUSE_REASONS[current.pauseReason].hint}</AlertDescription>
        </Alert>
      ) : null}
      {isDraft ? (
        <CampaignForm
          key={current.updatedAt}
          campaign={current}
          submitLabel="Save draft"
          readOnly={!canWrite}
          onSubmit={save}
        />
      ) : (
        <Tabs defaultValue="report">
          <TabsList>
            <TabsTrigger value="report">Report</TabsTrigger>
            <TabsTrigger value="recipients">Recipients</TabsTrigger>
            <TabsTrigger value="settings">Settings</TabsTrigger>
          </TabsList>
          <TabsContent value="report" className="pt-4">
            <CampaignReport campaignId={current.id} live={current.status === "SENDING"} />
          </TabsContent>
          <TabsContent value="recipients" className="pt-4">
            <CampaignRecipientsTable campaignId={current.id} />
          </TabsContent>
          <TabsContent value="settings" className="pt-4">
            <CampaignForm campaign={current} submitLabel="Save" readOnly onSubmit={save} />
          </TabsContent>
        </Tabs>
      )}
    </>
  );
}
