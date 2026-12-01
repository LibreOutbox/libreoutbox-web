import {
  browserTimezone,
  isValidTimezone,
  listTimezones,
  timezoneOptions,
  timezoneSchema,
} from "./timezones";

describe("timezones", () => {
  it.each([
    ["Europe/Berlin", true],
    ["UTC", true],
    ["Mars/Olympus", false],
  ])("given %s, when validating, then valid is %s", (zone, expected) => {
    // WHEN
    const valid = isValidTimezone(zone);

    // THEN
    expect(valid).toBe(expected);
    expect(timezoneSchema.safeParse(zone).success).toBe(expected);
  });

  it("given the browser, when listing, then UTC comes first and the browser zone is known", () => {
    // WHEN
    const zones = listTimezones();

    // THEN
    expect(zones[0]).toBe("UTC");
    expect(isValidTimezone(browserTimezone())).toBe(true);
  });

  it("given a current value the browser does not list, when building options, then it is kept", () => {
    // WHEN
    const options = timezoneOptions("Etc/Unknown-Legacy");

    // THEN
    expect(options[0]).toEqual({ value: "Etc/Unknown-Legacy", label: "Etc/Unknown-Legacy" });
  });

  it("given an engine without supportedValuesOf, when listing, then a fallback list is used", () => {
    // GIVEN
    vi.spyOn(Intl, "supportedValuesOf").mockReturnValue([]);

    // WHEN
    const zones = listTimezones();

    // THEN
    expect(zones).toContain("Europe/London");
  });
});
