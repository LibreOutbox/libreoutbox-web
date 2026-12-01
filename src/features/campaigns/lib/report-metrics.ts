import { safeRatio } from "@/lib/format";

import type { CampaignReport } from "../api/campaigns";

export type FunnelStep = { label: string; value: number };

export function funnel(report: CampaignReport): FunnelStep[] {
  return [
    { label: "Recipients", value: report.recipients },
    { label: "Submitted", value: report.submitted },
    { label: "Delivered", value: report.delivered },
    { label: "Opened", value: report.opened },
    { label: "Clicked", value: report.clicked },
  ];
}

/** Rates from the API's precomputed counters; `null` while a denominator is still 0. */
export function reportRates(report: CampaignReport) {
  const { rates } = report;

  return {
    delivery: rates.deliveredPerSubmitted,
    open: rates.openedPerDelivered,
    click: rates.clickedPerDelivered,
    bounce: rates.bouncedPerSubmitted,
    complaint: rates.complainedPerSubmitted,
    unsubscribe: rates.unsubscribedPerDelivered,
  };
}

/** Share of recipients that have been processed (sent, failed, skipped or cancelled). */
export function progress(report: CampaignReport): number {
  return safeRatio(
    report.sent + report.failed + report.skipped + report.cancelled,
    report.recipients,
  );
}
