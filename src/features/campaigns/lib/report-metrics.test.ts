import type { CampaignReport } from "../api/campaigns";
import { funnel, progress, reportRates } from "./report-metrics";

const report: CampaignReport = {
  campaignId: "c1",
  status: "SENDING",
  expectedRecipients: 100,
  recipients: 100,
  pending: 0,
  queued: 10,
  sent: 80,
  failed: 5,
  skipped: 5,
  cancelled: 0,
  submitted: 80,
  delivered: 76,
  opened: 38,
  clicked: 19,
  bounced: 4,
  complained: 1,
  unsubscribed: 2,
  rates: {
    deliveredPerSubmitted: 0.95,
    bouncedPerSubmitted: 0.05,
    complainedPerSubmitted: 0.0125,
    openedPerDelivered: 0.5,
    clickedPerDelivered: 0.25,
    clickedPerOpened: 0.5,
    unsubscribedPerDelivered: 2 / 76,
  },
};

describe("report metrics", () => {
  it("given API rates, when reading rates, then they map to the report's labels", () => {
    // WHEN
    const rates = reportRates(report);

    // THEN
    expect(rates).toEqual({
      delivery: 0.95,
      open: 0.5,
      click: 0.25,
      bounce: 0.05,
      complaint: 0.0125,
      unsubscribe: 2 / 76,
    });
  });

  it("given processed recipients, when computing progress, then sent, failed, skipped and cancelled count", () => {
    // WHEN
    const value = progress({ ...report, cancelled: 10 });

    // THEN
    expect(value).toBe(1);
  });

  it("given an empty report, when computing, then progress is zero and the funnel has five steps", () => {
    // GIVEN
    const empty = { ...report, recipients: 0, sent: 0, failed: 0, skipped: 0 };

    // WHEN
    const result = { progress: progress(empty), steps: funnel(empty).length };

    // THEN
    expect(result).toEqual({ progress: 0, steps: 5 });
  });
});
