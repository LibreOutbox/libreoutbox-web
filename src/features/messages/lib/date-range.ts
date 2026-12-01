const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

function parseLocalDate(value: string): Date | null {
  const match = DATE.exec(value);

  if (!match) {
    return null;
  }

  const [, year, month, day] = match.map(Number);
  const date = new Date(year ?? 0, (month ?? 1) - 1, day ?? 1);

  // Reject dates that roll over, such as 2026-02-31.
  return date.getMonth() === (month ?? 1) - 1 && date.getDate() === day ? date : null;
}

/**
 * Turns the date inputs (`YYYY-MM-DD`, the viewer's time zone) into the creation-time bounds the
 * API expects: from the start of the first day to the end of the last day, as ISO instants.
 * Invalid or empty dates give no bound.
 */
export function toCreationRange(from: string, to: string): { from?: string; to?: string } {
  const start = parseLocalDate(from);
  const end = parseLocalDate(to);

  if (end) {
    end.setHours(23, 59, 59, 999);
  }

  return {
    ...(start ? { from: start.toISOString() } : {}),
    ...(end ? { to: end.toISOString() } : {}),
  };
}
