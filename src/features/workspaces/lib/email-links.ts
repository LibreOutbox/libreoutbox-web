import type { EmailLinkDefaults, EmailLinks, EmailLinksUpdate } from "../api/workspaces";

/**
 * Email link templates of a workspace: URLs with `{token}` (and `{index}` for clicks) that
 * LibreOutbox puts into emails instead of its own endpoints. The checks mirror the server's
 * `EmailLinkTemplateValidator`; the server stays the authority (for example, it also accepts plain
 * http for any host when the instance allows private networks, which the dashboard cannot know).
 */
export const EMAIL_LINK_FIELDS = [
  "oneClickUnsubscribeUrl",
  "unsubscribeUrl",
  "openTrackingUrl",
  "clickTrackingUrl",
  "providerFeedbackUrl",
] as const satisfies readonly (keyof EmailLinkDefaults)[];

export type EmailLinkField = (typeof EMAIL_LINK_FIELDS)[number];

/** Form values: one template per link, `""` for the default. */
export type EmailLinkValues = Record<EmailLinkField, string>;

export const TOKEN_PLACEHOLDER = "{token}";
export const INDEX_PLACEHOLDER = "{index}";
export const EMAIL_LINK_MAX_LENGTH = 500;

/** The placeholders each link must contain exactly once. */
export const EMAIL_LINK_PLACEHOLDERS: Record<EmailLinkField, readonly string[]> = {
  oneClickUnsubscribeUrl: [TOKEN_PLACEHOLDER],
  unsubscribeUrl: [TOKEN_PLACEHOLDER],
  openTrackingUrl: [TOKEN_PLACEHOLDER],
  clickTrackingUrl: [TOKEN_PLACEHOLDER, INDEX_PLACEHOLDER],
  providerFeedbackUrl: [TOKEN_PLACEHOLDER],
};

/** What the sample link shows for each placeholder. */
export const SAMPLE_TOKEN = "a1b2c3d4e5f6";
export const SAMPLE_INDEX = "0";

export const EMAIL_LINK_ERROR_CODES = [
  "LENGTH",
  "INVALID",
  "INSECURE_URL",
  "PLACEHOLDER_MISSING",
  "PLACEHOLDER_DUPLICATE",
  "PLACEHOLDER_UNKNOWN",
  "PLACEHOLDER_IN_HOST",
] as const;

export type EmailLinkErrorCode = (typeof EMAIL_LINK_ERROR_CODES)[number];

const SCHEME_AND_AUTHORITY = /^[A-Za-z][A-Za-z0-9+.-]*:\/\//;
const PRINTABLE_ASCII = /^[\x21-\x7E]*$/;
const IPV4_LOOPBACK = /^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/;

function isIndexed(field: EmailLinkField): boolean {
  return EMAIL_LINK_PLACEHOLDERS[field].includes(INDEX_PLACEHOLDER);
}

function occurrences(text: string, part: string): number {
  return text.split(part).length - 1;
}

/** Where the host part ends (the first `/`, `?` or `#` after `scheme://`); 0 without a scheme. */
function authorityEnd(template: string): number {
  const scheme = SCHEME_AND_AUTHORITY.exec(template);

  if (!scheme) {
    return 0;
  }

  const rest = template.slice(scheme[0].length);
  const end = rest.search(/[/?#]/);

  return scheme[0].length + (end < 0 ? rest.length : end);
}

function checkPlaceholders(field: EmailLinkField, template: string): EmailLinkErrorCode | null {
  const tokens = occurrences(template, TOKEN_PLACEHOLDER);
  const indexes = occurrences(template, INDEX_PLACEHOLDER);
  const rest = template.replaceAll(TOKEN_PLACEHOLDER, "").replaceAll(INDEX_PLACEHOLDER, "");
  const indexed = isIndexed(field);

  if (rest.includes("{") || rest.includes("}") || (!indexed && indexes > 0)) {
    return "PLACEHOLDER_UNKNOWN";
  }

  if (tokens === 0 || (indexed && indexes === 0)) {
    return "PLACEHOLDER_MISSING";
  }

  if (tokens > 1 || indexes > 1) {
    return "PLACEHOLDER_DUPLICATE";
  }

  if (template.slice(0, authorityEnd(template)).includes("{")) {
    return "PLACEHOLDER_IN_HOST";
  }

  return null;
}

/** Loopback by name or literal address (`localhost`, `*.localhost`, `127.x.x.x`, `[::1]`). */
export function isLoopbackHost(hostname: string): boolean {
  const host = hostname.toLowerCase();

  return (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    IPV4_LOOPBACK.test(host) ||
    host === "[::1]"
  );
}

function checkUrl(template: string): EmailLinkErrorCode | null {
  const scheme = SCHEME_AND_AUTHORITY.exec(template);

  // Browsers repair "https:///path" into a host, Java's URI (the server) does not.
  if (!scheme || authorityEnd(template) === scheme[0].length) {
    return "INVALID";
  }

  let url: URL;

  try {
    url = new URL(
      template.replaceAll(TOKEN_PLACEHOLDER, "t").replaceAll(INDEX_PLACEHOLDER, SAMPLE_INDEX),
    );
  } catch {
    return "INVALID";
  }

  const http = url.protocol === "http:";

  if (url.protocol !== "https:" && !http) {
    return "INSECURE_URL";
  }

  if (!url.hostname) {
    return "INVALID";
  }

  if (http && !isLoopbackHost(url.hostname)) {
    return "INSECURE_URL";
  }

  if (url.username || url.password || template.includes("#")) {
    return "INVALID";
  }

  return null;
}

/**
 * The first problem of a (trimmed, non-empty) link template, with the server's error code, or null
 * when it is valid: at most 500 printable ASCII characters, the link's placeholders exactly once and
 * only in the path or query, an absolute https URL (http for loopback hosts) without user
 * information or fragment.
 */
export function checkEmailLinkTemplate(
  field: EmailLinkField,
  template: string,
): EmailLinkErrorCode | null {
  if (template.length > EMAIL_LINK_MAX_LENGTH) {
    return "LENGTH";
  }

  if (!PRINTABLE_ASCII.test(template)) {
    return "INVALID";
  }

  return checkPlaceholders(field, template) ?? checkUrl(template);
}

function isEmailLinkErrorCode(code: string): code is EmailLinkErrorCode {
  return (EMAIL_LINK_ERROR_CODES as readonly string[]).includes(code);
}

/** A friendly message for an error code of a link template; null for an unknown code. */
export function emailLinkErrorMessage(field: EmailLinkField, code: string): string | null {
  if (!isEmailLinkErrorCode(code)) {
    return null;
  }

  const placeholders = EMAIL_LINK_PLACEHOLDERS[field].join(" and ");

  switch (code) {
    case "LENGTH":
      return `Use at most ${String(EMAIL_LINK_MAX_LENGTH)} characters.`;
    case "INVALID":
      return "Enter an absolute URL such as https://links.example.com/u/{token}, without spaces, user name or #fragment.";
    case "INSECURE_URL":
      return "Use an https URL. Plain http works only for localhost.";
    case "PLACEHOLDER_MISSING":
      return `Include ${placeholders}.`;
    case "PLACEHOLDER_DUPLICATE":
      return "Use each placeholder only once.";
    case "PLACEHOLDER_UNKNOWN":
      return `Only ${placeholders} can be used as placeholders.`;
    case "PLACEHOLDER_IN_HOST":
      return "Put placeholders in the path or query, not in the host name.";
  }
}

/** The link field of a server or form path such as `links.clickTrackingUrl`, or null. */
export function emailLinkFieldOf(path: string): EmailLinkField | null {
  const field = path.replace(/^links\./, "");

  return EMAIL_LINK_FIELDS.find((known) => known === field) ?? null;
}

/** The workspace's templates as form values (`""` for the default). */
export function toEmailLinkValues(links: EmailLinks): EmailLinkValues {
  return {
    oneClickUnsubscribeUrl: links.oneClickUnsubscribeUrl ?? "",
    unsubscribeUrl: links.unsubscribeUrl ?? "",
    openTrackingUrl: links.openTrackingUrl ?? "",
    clickTrackingUrl: links.clickTrackingUrl ?? "",
    providerFeedbackUrl: links.providerFeedbackUrl ?? "",
  };
}

/**
 * Only the templates that differ from the saved ones, trimmed like the server trims them; a cleared
 * field becomes `""`, which resets the link to its default.
 */
export function changedEmailLinks(
  saved: EmailLinkValues,
  values: EmailLinkValues,
): EmailLinksUpdate {
  const changes: EmailLinksUpdate = {};

  for (const field of EMAIL_LINK_FIELDS) {
    const next = values[field].trim();

    if (next !== saved[field].trim()) {
      changes[field] = next;
    }
  }

  return changes;
}

/**
 * The template a link uses while its own field is empty: the default, except for the body
 * unsubscribe link, which falls back to the one-click link before the default (like the server).
 */
export function fallbackEmailLinkTemplate(
  field: EmailLinkField,
  values: EmailLinkValues,
  defaults: EmailLinkDefaults,
): string {
  if (field === "unsubscribeUrl") {
    return values.oneClickUnsubscribeUrl.trim() || defaults.unsubscribeUrl;
  }

  return defaults[field];
}

/** The template a link uses for the current values: its own, or the fallback. */
export function effectiveEmailLinkTemplate(
  field: EmailLinkField,
  values: EmailLinkValues,
  defaults: EmailLinkDefaults,
): string {
  return values[field].trim() || fallbackEmailLinkTemplate(field, values, defaults);
}

/** An example link of a template, with a sample token and link index. */
export function buildEmailLinkExample(template: string): string {
  return template
    .replaceAll(TOKEN_PLACEHOLDER, SAMPLE_TOKEN)
    .replaceAll(INDEX_PLACEHOLDER, SAMPLE_INDEX);
}
