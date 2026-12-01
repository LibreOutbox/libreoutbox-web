import { formatDateTime } from "@/lib/format";

import type { Campaign } from "../api/campaigns";

type CampaignTimes = Pick<
  Campaign,
  "status" | "scheduledAt" | "startedAt" | "completedAt" | "createdAt"
>;

/**
 * The most telling moment of a campaign for its page header: when it finished, started or is due
 * to start, falling back to when it was created. A campaign sent at once also has a `scheduledAt`
 * (the launch time), so "Scheduled for" is shown only while it is still waiting.
 */
export function campaignTiming(campaign: CampaignTimes): string {
  if (campaign.completedAt) {
    return `Completed ${formatDateTime(campaign.completedAt)}`;
  }

  if (campaign.startedAt) {
    return `Started ${formatDateTime(campaign.startedAt)}`;
  }

  if (campaign.status === "SCHEDULED" && campaign.scheduledAt) {
    return `Scheduled for ${formatDateTime(campaign.scheduledAt)}`;
  }

  return `Created ${formatDateTime(campaign.createdAt)}`;
}
