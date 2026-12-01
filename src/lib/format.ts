import { format, formatDistanceToNowStrict, isValid, parseISO } from "date-fns";

function toDate(value: string | Date | null | undefined): Date | null {
  if (!value) {
    return null;
  }

  const date = typeof value === "string" ? parseISO(value) : value;

  return isValid(date) ? date : null;
}

/** `28 Nov 2026, 10:15` (local time), or an em dash for missing values. */
export function formatDateTime(value: string | Date | null | undefined): string {
  const date = toDate(value);

  return date ? format(date, "d MMM yyyy, HH:mm") : "—";
}

/** `28 Nov 2026`, or an em dash for missing values. */
export function formatDate(value: string | Date | null | undefined): string {
  const date = toDate(value);

  return date ? format(date, "d MMM yyyy") : "—";
}

/** `5 minutes ago` / `in 2 days`, or an em dash for missing values. */
export function formatRelative(value: string | Date | null | undefined, now?: Date): string {
  const date = toDate(value);

  if (!date) {
    return "—";
  }

  const reference = now ?? new Date();

  return Math.abs(reference.getTime() - date.getTime()) < 45_000
    ? "just now"
    : formatDistanceToNowStrict(date, { addSuffix: true });
}

const numberFormatter = new Intl.NumberFormat("en");
const compactFormatter = new Intl.NumberFormat("en", {
  notation: "compact",
  maximumFractionDigits: 1,
});
const percentFormatter = new Intl.NumberFormat("en", {
  style: "percent",
  maximumFractionDigits: 1,
});

export function formatNumber(value: number | null | undefined): string {
  return typeof value === "number" && Number.isFinite(value) ? numberFormatter.format(value) : "—";
}

export function formatCompact(value: number | null | undefined): string {
  return typeof value === "number" && Number.isFinite(value) ? compactFormatter.format(value) : "—";
}

/** Formats a ratio (0.256 → `25.6%`). */
export function formatPercent(ratio: number | null | undefined): string {
  return typeof ratio === "number" && Number.isFinite(ratio) ? percentFormatter.format(ratio) : "—";
}

/** `numerator / denominator` as a ratio, 0 when the denominator is 0. */
export function safeRatio(numerator: number, denominator: number): number {
  return denominator > 0 ? numerator / denominator : 0;
}

/** `SENT` → `Sent`, `TIMED_OUT` → `Timed out`. */
/** Words that stay upper case when an enum value is humanized (`API` reads "API", not "Api"). */
const ACRONYMS = new Set(["API", "HTML", "ID", "MCP", "SMTP", "URL"]);

export function humanizeEnum(value: string | null | undefined): string {
  if (!value) {
    return "—";
  }

  const words = value
    .split("_")
    .map((word) => (ACRONYMS.has(word.toUpperCase()) ? word.toUpperCase() : word.toLowerCase()))
    .join(" ");

  return words.charAt(0).toUpperCase() + words.slice(1);
}
