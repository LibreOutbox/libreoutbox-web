import { z } from "zod";

/** Name of the `<meta>` tag the root layout uses to hand runtime configuration to the browser. */
export const API_URL_META_NAME = "libreoutbox-api-url";

/** Name of the `<meta>` tag carrying the documentation base URL (absent when it is not configured). */
export const DOCS_URL_META_NAME = "libreoutbox-docs-url";

/**
 * The server's public URL, for example `https://api.example.com` (or a reverse-proxy prefix such as
 * `https://example.com/libreoutbox`). API paths come from the OpenAPI document and already start
 * with `/api`, so a trailing `/api` (the documented value before the generated client) is accepted
 * and removed.
 */
const httpUrlSchema = z
  .url({ protocol: /^https?$/, error: "must be an absolute http(s) URL" })
  .transform((value) => value.replace(/\/+$/, "").replace(/\/api$/, ""));

const docsUrlSchema = z
  .url({ protocol: /^https?$/, error: "must be an absolute http(s) URL" })
  .transform((value) => value.replace(/\/+$/, ""));

/**
 * Public runtime configuration. Everything here is sent to the browser, so it must never contain
 * secrets.
 */
export const runtimeEnvSchema = z.object({
  apiUrl: httpUrlSchema,
  /**
   * Base URL of the documentation site, for example `https://docs.example.com`. Optional: in-app
   * documentation links are hidden when it is not set.
   */
  docsUrl: docsUrlSchema.optional(),
});

export type RuntimeEnv = z.infer<typeof runtimeEnvSchema>;

type EnvSource = Record<string, string | undefined>;

/** An unset or blank optional variable counts as not configured. */
function optional(value: string | undefined): string | undefined {
  return value?.trim() ? value.trim() : undefined;
}

/**
 * Reads the runtime configuration on the server. `LIBREOUTBOX_API_URL` and `LIBREOUTBOX_DOCS_URL` are
 * read at request time, so a single Docker image works for every deployment; the `NEXT_PUBLIC_*`
 * variants are build-time fallbacks for local development.
 */
export function readServerRuntimeEnv(source: EnvSource = process.env): RuntimeEnv {
  const apiUrl = source.LIBREOUTBOX_API_URL ?? source.NEXT_PUBLIC_LIBREOUTBOX_API_URL;
  const docsUrl = optional(source.LIBREOUTBOX_DOCS_URL ?? source.NEXT_PUBLIC_LIBREOUTBOX_DOCS_URL);
  const parsed = runtimeEnvSchema.safeParse({ apiUrl, docsUrl });

  if (!parsed.success) {
    const docsInvalid = parsed.error.issues.some((issue) => issue.path[0] === "docsUrl");

    throw new Error(
      docsInvalid
        ? "Invalid configuration: LIBREOUTBOX_DOCS_URL must be the absolute http(s) URL of the documentation, or unset."
        : "Invalid configuration: set LIBREOUTBOX_API_URL (or NEXT_PUBLIC_LIBREOUTBOX_API_URL) to the absolute http(s) URL of the LibreOutbox API.",
    );
  }

  return parsed.data;
}

let cachedClientEnv: RuntimeEnv | null = null;

function readMeta(name: string): string | undefined {
  if (typeof document === "undefined") {
    return undefined;
  }

  const meta = document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);

  return meta?.content || undefined;
}

/** Reads the runtime configuration in the browser (from the layout's meta tags, then the build-time fallbacks). */
export function getClientRuntimeEnv(): RuntimeEnv {
  if (cachedClientEnv) {
    return cachedClientEnv;
  }

  const apiUrl = readMeta(API_URL_META_NAME) ?? process.env.NEXT_PUBLIC_LIBREOUTBOX_API_URL;
  // The server validated the meta value; an invalid build-time fallback only hides the docs links.
  const docs = docsUrlSchema.safeParse(
    optional(readMeta(DOCS_URL_META_NAME) ?? process.env.NEXT_PUBLIC_LIBREOUTBOX_DOCS_URL),
  );
  const parsed = runtimeEnvSchema.safeParse({
    apiUrl,
    docsUrl: docs.success ? docs.data : undefined,
  });

  if (!parsed.success) {
    throw new Error("The LibreOutbox API URL is not configured.");
  }

  cachedClientEnv = parsed.data;

  return cachedClientEnv;
}

/** Test helper: forget the cached client configuration. */
export function resetClientRuntimeEnvForTests() {
  cachedClientEnv = null;
}

/** Returns the origin of a URL, or null when it cannot be parsed. */
export function toOrigin(value: string | undefined | null): string | null {
  if (!value) {
    return null;
  }

  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}
