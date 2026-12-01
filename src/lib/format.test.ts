import {
  formatCompact,
  formatDate,
  formatDateTime,
  formatNumber,
  formatPercent,
  formatRelative,
  humanizeEnum,
  safeRatio,
} from "./format";

describe("date formatting", () => {
  it("given an ISO timestamp, when formatting, then a readable local date is returned", () => {
    // GIVEN
    const value = new Date(2026, 10, 28, 10, 15).toISOString();

    // WHEN
    const results = [formatDateTime(value), formatDate(value)];

    // THEN
    expect(results).toEqual(["28 Nov 2026, 10:15", "28 Nov 2026"]);
  });

  it.each([[null], [undefined], [""], ["not a date"]])(
    "given %j, when formatting, then an em dash is returned",
    (value) => {
      // WHEN
      const results = [formatDateTime(value), formatDate(value), formatRelative(value)];

      // THEN
      expect(results).toEqual(["—", "—", "—"]);
    },
  );

  it("given a timestamp a few seconds ago, when formatting relative to now, then it reads just now", () => {
    // GIVEN
    const now = new Date();
    const value = new Date(now.getTime() - 5_000);

    // WHEN
    const result = formatRelative(value, now);

    // THEN
    expect(result).toBe("just now");
  });

  it("given a timestamp a few seconds ago, when formatting without a reference time, then it reads just now", () => {
    // GIVEN
    const value = new Date(Date.now() - 2_000);

    // WHEN
    const result = formatRelative(value);

    // THEN
    expect(result).toBe("just now");
  });

  it("given an older timestamp, when formatting relatively, then a distance is returned", () => {
    // GIVEN
    const value = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);

    // WHEN
    const result = formatRelative(value, new Date());

    // THEN
    expect(result).toBe("3 days ago");
  });
});

describe("number formatting", () => {
  it.each([
    [formatNumber, 1234567, "1,234,567"],
    [formatCompact, 12_500, "12.5K"],
    [formatPercent, 0.256, "25.6%"],
    [formatNumber, Number.NaN, "—"],
    [formatCompact, undefined, "—"],
    [formatPercent, null, "—"],
  ])("given a formatter and %j, when formatting, then returns %j", (formatter, value, expected) => {
    // WHEN
    const result = formatter(value);

    // THEN
    expect(result).toBe(expected);
  });

  it.each([
    [1, 4, 0.25],
    [3, 0, 0],
  ])(
    "given %i / %i, when computing a safe ratio, then returns %d",
    (numerator, denominator, expected) => {
      // WHEN
      const result = safeRatio(numerator, denominator);

      // THEN
      expect(result).toBe(expected);
    },
  );
});

describe("humanizeEnum", () => {
  it.each([
    ["SENT", "Sent"],
    ["TIMED_OUT", "Timed out"],
    ["API", "API"],
    ["INVALID_SMTP_URL", "Invalid SMTP URL"],
    [null, "—"],
  ])("given %j, when humanising, then returns %j", (value, expected) => {
    // WHEN
    const result = humanizeEnum(value);

    // THEN
    expect(result).toBe(expected);
  });
});
