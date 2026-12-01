import { describeTracking, eventSourceSuffix } from "./tracking";

describe("describeTracking", () => {
  it.each([
    ["NONE", "NONE", "Not tracked"],
    ["LIBREOUTBOX", "NONE", "Opens: LibreOutbox · Clicks: off"],
    ["PROVIDER", "PROVIDER", "Opens: provider · Clicks: provider"],
  ] as const)(
    "given opens %s and clicks %s, when describing, then says %j",
    (opens, clicks, text) => {
      // WHEN
      const result = describeTracking({ openTracking: opens, clickTracking: clicks });

      // THEN
      expect(result).toBe(text);
    },
  );
});

describe("eventSourceSuffix", () => {
  it.each([
    ["OPENED", "LIBREOUTBOX", " · tracked by LibreOutbox"],
    ["CLICKED", "PROVIDER", " · reported by the provider"],
    ["DELIVERED", "PROVIDER", ""],
    ["SENT", "LIBREOUTBOX", ""],
  ] as const)(
    "given a %s event from %s, when describing, then returns %j",
    (type, source, note) => {
      // WHEN
      const result = eventSourceSuffix({ type, source });

      // THEN
      expect(result).toBe(note);
    },
  );
});
