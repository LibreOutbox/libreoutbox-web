const PLACEHOLDER_ORIGIN = "https://libreoutbox.invalid";
const DEFAULT_RETURN_TO = "/";
const PUBLIC_AUTH_PATHS = new Set(["/login", "/setup", "/signup"]);

function hasControlCharacter(value: string) {
  return /\p{Cc}/u.test(value);
}

/**
 * Accepts only same-origin relative paths (`/contacts?page=2`): one leading slash that is not
 * followed by another slash or a backslash, no control characters, and not the sign-in pages
 * themselves (to avoid redirect loops). Returns null for anything else.
 */
export function sanitizeReturnTo(value: string | null | undefined): string | null {
  if (!value?.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return null;
  }

  if (hasControlCharacter(value)) {
    return null;
  }

  try {
    const url = new URL(value, PLACEHOLDER_ORIGIN);

    if (url.origin !== PLACEHOLDER_ORIGIN || PUBLIC_AUTH_PATHS.has(url.pathname)) {
      return null;
    }

    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return null;
  }
}

/** The sanitised return path, or the dashboard home when it is missing or unsafe. */
export function resolveReturnTo(value: string | null | undefined): string {
  return sanitizeReturnTo(value) ?? DEFAULT_RETURN_TO;
}

/** `/login`, with a sanitised `returnTo` query parameter when one is given and an optional email to prefill. */
export function buildLoginHref(returnTo?: string | null, email?: string): string {
  const safe = sanitizeReturnTo(returnTo);
  const params = new URLSearchParams();

  if (safe && safe !== DEFAULT_RETURN_TO) {
    params.set("returnTo", safe);
  }

  if (email) {
    params.set("email", email);
  }

  const query = params.toString();

  return query ? `/login?${query}` : "/login";
}

/** The current location as a return path (browser only). */
export function currentLocationReturnTo(): string | null {
  if (typeof window === "undefined") {
    return null;
  }

  const { pathname, search, hash } = window.location;

  return sanitizeReturnTo(`${pathname}${search}${hash}`);
}
