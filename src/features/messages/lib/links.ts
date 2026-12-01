/** Only web links are opened from a preview; `javascript:`, `data:` and other schemes never are. */
export function isOpenableUrl(url: string): boolean {
  try {
    const { protocol } = new URL(url);

    return protocol === "https:" || protocol === "http:";
  } catch {
    return false;
  }
}

/** The host of a link, for a compact label ("example.com"); the full URL when it does not parse. */
export function linkHost(url: string): string {
  try {
    return new URL(url).host || url;
  } catch {
    return url;
  }
}
