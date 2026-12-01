/**
 * Six-field cron expressions as accepted by the API (`sec min hour day month weekday`, Spring
 * syntax). This is a syntax check for quick feedback; the server is the authority.
 */
const FIELD_RANGES: [name: string, min: number, max: number][] = [
  ["second", 0, 59],
  ["minute", 0, 59],
  ["hour", 0, 23],
  ["day of month", 1, 31],
  ["month", 1, 12],
  ["day of week", 0, 7],
];

const MONTH_NAMES = [
  "JAN",
  "FEB",
  "MAR",
  "APR",
  "MAY",
  "JUN",
  "JUL",
  "AUG",
  "SEP",
  "OCT",
  "NOV",
  "DEC",
];
const DAY_NAMES = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

function normaliseNames(field: string, index: number): string {
  const names = index === 4 ? MONTH_NAMES : index === 5 ? DAY_NAMES : null;

  if (!names) {
    return field;
  }

  return names.reduce(
    (result, name, position) =>
      result.replaceAll(name, String(index === 4 ? position + 1 : position)),
    field.toUpperCase(),
  );
}

function isNumberInRange(value: string, min: number, max: number) {
  if (!/^\d+$/.test(value)) {
    return false;
  }

  const number = Number(value);

  return number >= min && number <= max;
}

function isValidPart(part: string, min: number, max: number): boolean {
  const [range, step, ...rest] = part.split("/");

  if (rest.length > 0 || range === undefined || range === "") {
    return false;
  }

  if (step !== undefined && !isNumberInRange(step, 1, max)) {
    return false;
  }

  if (range === "*" || range === "?") {
    return true;
  }

  const [start, end, ...extra] = range.split("-");

  if (extra.length > 0 || start === undefined || !isNumberInRange(start, min, max)) {
    return false;
  }

  return end === undefined || (isNumberInRange(end, min, max) && Number(end) >= Number(start));
}

/** Returns an error message, or null when the expression looks valid. */
export function validateCron(expression: string): string | null {
  const fields = expression.trim().split(/\s+/);

  if (fields.length !== 6) {
    return "Use 6 fields: second minute hour day month weekday (for example 0 0 9 * * MON).";
  }

  for (const [index, rawField] of fields.entries()) {
    const range = FIELD_RANGES[index];

    if (!range) {
      return "Invalid cron expression.";
    }

    const [name, min, max] = range;
    const field = normaliseNames(rawField, index);

    if (!field.split(",").every((part) => isValidPart(part, min, max))) {
      return `Invalid ${name} field "${rawField}".`;
    }
  }

  return null;
}

export const CRON_PRESETS: { label: string; cron: string }[] = [
  { label: "Every hour", cron: "0 0 * * * *" },
  { label: "Every day at 09:00", cron: "0 0 9 * * *" },
  { label: "Every Monday at 09:00", cron: "0 0 9 * * MON" },
  { label: "First day of the month at 09:00", cron: "0 0 9 1 * *" },
];
