import { z } from "zod";

export function isValidTimezone(value: string): boolean {
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });

    return true;
  } catch {
    return false;
  }
}

export const timezoneSchema = z
  .string()
  .trim()
  .min(1, "Choose a timezone.")
  .refine(isValidTimezone, "Unknown IANA timezone (for example Europe/Berlin).");

/** The browser's timezone, used as the default for new workspaces and schedules. */
export function browserTimezone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
}

const FALLBACK_TIMEZONES = [
  "UTC",
  "Europe/London",
  "Europe/Berlin",
  "America/New_York",
  "America/Los_Angeles",
  "Asia/Tokyo",
];

/** IANA timezones known to the browser, UTC first (falls back to a short list on older engines). */
export function listTimezones(): string[] {
  const supported = (Intl as { supportedValuesOf?: (key: string) => string[] }).supportedValuesOf?.(
    "timeZone",
  );

  if (!supported || supported.length === 0) {
    return FALLBACK_TIMEZONES;
  }

  return ["UTC", ...supported.filter((zone) => zone !== "UTC")];
}

/** Options for a timezone select, keeping a current value that the browser does not list. */
export function timezoneOptions(current?: string | null): { value: string; label: string }[] {
  const zones = listTimezones();
  const all = current && !zones.includes(current) ? [current, ...zones] : zones;

  return all.map((zone) => ({ value: zone, label: zone }));
}
