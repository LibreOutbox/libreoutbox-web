const STORAGE_KEY = "libreoutbox.dismissedUpdates";

/** The update notices dismissed in this browser (see `noticeKey`). */
export function readDismissedNotices(): string[] {
  try {
    const stored: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]");

    return Array.isArray(stored) ? stored.filter((key) => typeof key === "string") : [];
  } catch {
    return [];
  }
}

/** Remembers the dismissed notices; only the current ones are kept, so the list cannot grow. */
export function writeDismissedNotices(keys: readonly string[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(keys));
  } catch {
    // Storage can be unavailable (private mode): the notice then comes back on the next page load.
  }
}
