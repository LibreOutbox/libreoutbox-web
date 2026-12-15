import { messageRefreshInterval, SENT_POLL_WINDOW_MS } from "./messages";

const NOW = Date.parse("2026-12-16T12:00:00Z");

describe("messageRefreshInterval", () => {
  it.each([
    ["QUEUED", null, 3000],
    ["SENT", new Date(NOW - 60_000).toISOString(), 15_000],
    ["SENT", new Date(NOW - SENT_POLL_WINDOW_MS - 1).toISOString(), 0],
    ["SENT", null, 0],
    ["FAILED", new Date(NOW - 60_000).toISOString(), 0],
  ] as const)(
    "given a %s message sent at %s, when choosing the interval, then it is %i",
    (status, sentAt, expected) => {
      // WHEN
      const interval = messageRefreshInterval({ status, sentAt }, NOW);

      // THEN
      expect(interval).toBe(expected);
    },
  );

  it("given no message yet, when choosing the interval, then it does not poll", () => {
    // WHEN
    const interval = messageRefreshInterval(undefined, NOW);

    // THEN
    expect(interval).toBe(0);
  });
});
