import {
  describeDuration,
  isValidDuration,
  parseIsoDuration,
  toIsoDuration,
  toSimpleDuration,
} from "./durations";

describe("parseIsoDuration", () => {
  it.each([
    ["P1D", { days: 1 }],
    ["PT30M", { minutes: 30 }],
    ["P2DT3H", { days: 2, hours: 3 }],
    ["P1W", { weeks: 1 }],
    ["P1Y2M", { years: 1, months: 2 }],
    ["PT1.5S", { seconds: 1.5 }],
    ["pt5m", { minutes: 5 }],
  ])("given %s, when parsing, then returns its parts", (value, expected) => {
    // WHEN
    const parts = parseIsoDuration(value);

    // THEN
    expect(parts).toMatchObject(expected);
  });

  it.each([
    ["P"],
    ["PT"],
    ["1D"],
    ["P1H"],
    ["PT1D"],
    ["P-1D"],
    [""],
    [null],
    [undefined],
    ["P1DT"],
  ])("given the invalid duration %j, when parsing, then returns null", (value) => {
    // WHEN
    const parts = parseIsoDuration(value);

    // THEN
    expect(parts).toBeNull();
  });
});

describe("isValidDuration", () => {
  it.each([
    ["P30D", true],
    ["PT1M", true],
    ["PT0M", false],
    ["P0D", false],
    ["P1H", false],
    [undefined, false],
  ])("given %j, when validating, then returns %s", (value, expected) => {
    // WHEN
    const valid = isValidDuration(value);

    // THEN
    expect(valid).toBe(expected);
  });
});

describe("toIsoDuration / toSimpleDuration", () => {
  it.each([
    [{ value: 15, unit: "minutes" as const }, "PT15M"],
    [{ value: 2, unit: "hours" as const }, "PT2H"],
    [{ value: 3, unit: "days" as const }, "P3D"],
    [{ value: 1, unit: "weeks" as const }, "P1W"],
  ])("given %j, when converting both ways, then the round trip is lossless", (simple, iso) => {
    // WHEN
    const converted = toIsoDuration(simple);
    const back = toSimpleDuration(converted);

    // THEN
    expect(converted).toBe(iso);
    expect(back).toEqual(simple);
  });

  it.each([["P1DT2H"], ["P1M"], ["PT30S"], ["nope"], ["P0D"]])(
    "given %s that is not a single unit, when simplifying, then returns null",
    (value) => {
      // WHEN
      const simple = toSimpleDuration(value);

      // THEN
      expect(simple).toBeNull();
    },
  );
});

describe("describeDuration", () => {
  it.each([
    ["P1D", "1 day"],
    ["P2DT3H", "2 days 3 hours"],
    ["PT1M", "1 minute"],
    ["P0D", "0 seconds"],
    ["garbage", "garbage"],
    [null, "—"],
  ])("given %j, when describing, then returns %j", (value, expected) => {
    // WHEN
    const text = describeDuration(value);

    // THEN
    expect(text).toBe(expected);
  });
});
