/**
 * ISO-8601 durations as used by the API (`P1D`, `PT30M`, `P2DT3H`). The builder edits a single
 * value + unit; anything more complex is kept as-is and shown as text.
 */
export const DURATION_UNITS = ["minutes", "hours", "days", "weeks"] as const;
export type DurationUnit = (typeof DURATION_UNITS)[number];

export type SimpleDuration = { value: number; unit: DurationUnit };

const DURATION_PATTERN =
  /^P(?!$)(?:(\d+)Y)?(?:(\d+)M)?(?:(\d+)W)?(?:(\d+)D)?(?:T(?=\d)(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?)?$/;

type DurationParts = {
  years: number;
  months: number;
  weeks: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
};

export function parseIsoDuration(value: string | null | undefined): DurationParts | null {
  if (!value) {
    return null;
  }

  const match = DURATION_PATTERN.exec(value.trim().toUpperCase());

  if (!match) {
    return null;
  }

  const at = (index: number) => Number(match[index] ?? 0);

  return {
    years: at(1),
    months: at(2),
    weeks: at(3),
    days: at(4),
    hours: at(5),
    minutes: at(6),
    seconds: at(7),
  };
}

/** Valid and strictly positive. */
export function isValidDuration(value: string | null | undefined): boolean {
  const parts = parseIsoDuration(value);

  return parts !== null && Object.values(parts).some((part) => part > 0);
}

export function toIsoDuration({ value, unit }: SimpleDuration): string {
  switch (unit) {
    case "minutes":
      return `PT${value}M`;
    case "hours":
      return `PT${value}H`;
    case "days":
      return `P${value}D`;
    case "weeks":
      return `P${value}W`;
  }
}

/** The single-unit form of a duration, or null when it mixes units (`P1DT2H`) or is invalid. */
export function toSimpleDuration(value: string | null | undefined): SimpleDuration | null {
  const parts = parseIsoDuration(value);

  if (!parts || parts.years > 0 || parts.months > 0 || parts.seconds > 0) {
    return null;
  }

  const candidates: [number, DurationUnit][] = [
    [parts.weeks, "weeks"],
    [parts.days, "days"],
    [parts.hours, "hours"],
    [parts.minutes, "minutes"],
  ];
  const nonZero = candidates.filter(([amount]) => amount > 0);
  const single = nonZero.length === 1 ? nonZero[0] : undefined;

  return single ? { value: single[0], unit: single[1] } : null;
}

const UNIT_LABELS: Record<keyof DurationParts, [string, string]> = {
  years: ["year", "years"],
  months: ["month", "months"],
  weeks: ["week", "weeks"],
  days: ["day", "days"],
  hours: ["hour", "hours"],
  minutes: ["minute", "minutes"],
  seconds: ["second", "seconds"],
};

/** `P2DT3H` → `2 days 3 hours`; returns the raw value when it cannot be parsed. */
export function describeDuration(value: string | null | undefined): string {
  const parts = parseIsoDuration(value);

  if (!parts) {
    return value ?? "—";
  }

  const labels = (Object.keys(UNIT_LABELS) as (keyof DurationParts)[])
    .filter((key) => parts[key] > 0)
    .map((key) => `${parts[key]} ${UNIT_LABELS[key][parts[key] === 1 ? 0 : 1]}`);

  return labels.length > 0 ? labels.join(" ") : "0 seconds";
}
