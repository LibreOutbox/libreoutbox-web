/** Reads a cookie visible to scripts on this origin. */
export function readCookie(name: string): string | null {
  if (typeof document === "undefined" || !document.cookie) {
    return null;
  }

  const prefix = `${encodeURIComponent(name)}=`;

  for (const entry of document.cookie.split("; ")) {
    if (!entry.startsWith(prefix)) {
      continue;
    }

    const value = entry.slice(prefix.length);

    try {
      return decodeURIComponent(value);
    } catch {
      return value;
    }
  }

  return null;
}
