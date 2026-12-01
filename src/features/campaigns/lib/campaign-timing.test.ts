import { formatDateTime } from "@/lib/format";

import { campaignTiming } from "./campaign-timing";

const CREATED = "2026-12-01T09:00:00Z";
const SCHEDULED = "2026-12-02T09:00:00Z";
const STARTED = "2026-12-02T09:00:05Z";
const COMPLETED = "2026-12-02T09:10:00Z";

describe("campaignTiming", () => {
  it.each([
    ["a draft", { status: "DRAFT", createdAt: CREATED }, `Created ${formatDateTime(CREATED)}`],
    [
      "a scheduled campaign",
      { status: "SCHEDULED", createdAt: CREATED, scheduledAt: SCHEDULED },
      `Scheduled for ${formatDateTime(SCHEDULED)}`,
    ],
    [
      "a sending campaign",
      { status: "SENDING", createdAt: CREATED, scheduledAt: SCHEDULED, startedAt: STARTED },
      `Started ${formatDateTime(STARTED)}`,
    ],
    [
      "a completed campaign",
      {
        status: "COMPLETED",
        createdAt: CREATED,
        scheduledAt: SCHEDULED,
        startedAt: STARTED,
        completedAt: COMPLETED,
      },
      `Completed ${formatDateTime(COMPLETED)}`,
    ],
    [
      "a cancelled campaign that never started",
      { status: "CANCELLED", createdAt: CREATED, scheduledAt: SCHEDULED, startedAt: null },
      `Created ${formatDateTime(CREATED)}`,
    ],
  ] as const)("given %s, when describing its timing, then it reads %j", (_, campaign, expected) => {
    // WHEN
    const result = campaignTiming(campaign);

    // THEN
    expect(result).toBe(expected);
  });
});
