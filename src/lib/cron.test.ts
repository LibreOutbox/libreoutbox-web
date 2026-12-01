import { CRON_PRESETS, validateCron } from "./cron";

describe("validateCron", () => {
  it.each([
    ["0 0 9 * * *"],
    ["0 */15 * * * *"],
    ["0 0 9 * * MON-FRI"],
    ["0 0 9 1 JAN,JUL ?"],
    ["0 30 8-17/2 1,15 * 1-5"],
    ["59 59 23 31 12 7"],
    ...CRON_PRESETS.map((preset) => [preset.cron]),
  ])("given the valid expression %j, when validating, then returns null", (expression) => {
    // WHEN
    const error = validateCron(expression);

    // THEN
    expect(error).toBeNull();
  });

  it.each([
    ["0 9 * * *", "Use 6 fields"],
    ["0 0 9 * * * *", "Use 6 fields"],
    ["60 0 9 * * *", "second"],
    ["0 60 9 * * *", "minute"],
    ["0 0 24 * * *", "hour"],
    ["0 0 9 0 * *", "day of month"],
    ["0 0 9 * 13 *", "month"],
    ["0 0 9 * * 8", "day of week"],
    ["0 0 17-9 * * *", "hour"],
    ["0 */0 * * * *", "minute"],
    ["0 0 9 * * MON/2/3", "day of week"],
    ["0 0 , * * *", "hour"],
    ["0 0 a * * *", "hour"],
  ])(
    "given the invalid expression %j, when validating, then the message mentions %s",
    (expression, fragment) => {
      // WHEN
      const error = validateCron(expression);

      // THEN
      expect(error).toContain(fragment);
    },
  );
});
