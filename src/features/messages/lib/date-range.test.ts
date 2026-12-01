import { toCreationRange } from "./date-range";

describe("toCreationRange", () => {
  it("given a from and a to date, when converting, then the whole days in local time are covered", () => {
    // WHEN
    const range = toCreationRange("2026-11-01", "2026-11-02");

    // THEN
    expect(range.from).toBe(new Date(2026, 10, 1).toISOString());
    expect(range.to).toBe(new Date(2026, 10, 2, 23, 59, 59, 999).toISOString());
  });

  it.each([
    ["", "", {}],
    ["2026-02-31", "", {}],
    ["01/11/2026", "nope", {}],
    ["", "2026-13-01", {}],
  ])(
    "given from %j and to %j, when converting, then invalid dates give no bound",
    (from, to, expected) => {
      // WHEN
      const range = toCreationRange(from, to);

      // THEN
      expect(range).toEqual(expected);
    },
  );

  it("given only a to date, when converting, then only the upper bound is set", () => {
    // WHEN
    const range = toCreationRange("", "2026-11-30");

    // THEN
    expect(Object.keys(range)).toEqual(["to"]);
  });
});
