import { z } from "zod";

/** Name of the `<meta>` tag the root layout uses to hand runtime configuration to the browser. */
export const API_URL_META_NAME = "libreoutbox-api-url";

/** Name of the `<meta>` tag carrying the documentation base URL (absent when it is not configured). */
export const DOCS_URL_META_NAME = "libreoutbox-docs-url";

/** Name of the `<meta>` tag carrying the MCP server URL (absent when it follows the API URL). */
export const MCP_URL_META_NAME = "libreoutbox-mcp-url";

/**
 * The server's public URL, for example `https://api.example.com` (or a reverse-proxy prefix such as
 * `https://example.com/libreoutbox`). API paths come from the OpenAPI document and already start
 * with `/api`, so a trailing `/api` (the documented value before the generated client) is accepted
 * and removed.
 */
const httpUrlSchema = z
  .url({ protocol: /^https?$/, error: "must be an absolute http(s) URL" })
  .transform((value) => value.replace(/\/+$/, "").replace(/\/api$/, ""));

const absoluteUrlSchema = z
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
  docsUrl: absoluteUrlSchema.optional(),
  /**
   * The MCP server URL users add to their AI assistant, for example `https://mcp.example.com`, when
   * MCP is served from its own host. Optional: it defaults to the API URL followed by `/mcp`, and must
   * match the server's `LIBREOUTBOX_MCP_URL`.
   */
  mcpUrl: absoluteUrlSchema.optional(),
});

export type RuntimeEnv = z.infer<typeof runtimeEnvSchema>;

type EnvSource = Record<string, string | undefined>;

/** An unset or blank optional variable counts as not configured. */
function optional(value: string | undefined): string | undefined {
  return value?.trim() ? value.trim() : undefined;
}

/**
 * Reads the runtime configuration on the server. `LIBREOUTBOX_API_URL`, `LIBREOUTBOX_DOCS_URL` and
 * `LIBREOUTBOX_MCP_URL` are read at request time, so a single Docker image works for every
 * deployment; the `NEXT_PUBLIC_*` variants are build-time fallbacks for local development.
 */
export function readServerRuntimeEnv(source: EnvSource = process.env): RuntimeEnv {
  const apiUrl = source.LIBREOUTBOX_API_URL ?? source.NEXT_PUBLIC_LIBREOUTBOX_API_URL;
  const docsUrl = optional(source.LIBREOUTBOX_DOCS_URL ?? source.NEXT_PUBLIC_LIBREOUTBOX_DOCS_URL);
  const mcpUrl = optional(source.LIBREOUTBOX_MCP_URL ?? source.NEXT_PUBLIC_LIBREOUTBOX_MCP_URL);
  const parsed = runtimeEnvSchema.safeParse({ apiUrl, docsUrl, mcpUrl });

  if (!parsed.success) {
    const invalid = new Set(parsed.error.issues.map((issue) => issue.path[0]));

    throw new Error(
      invalid.has("apiUrl")
        ? "Invalid configuration: set LIBREOUTBOX_API_URL (or NEXT_PUBLIC_LIBREOUTBOX_API_URL) to the absolute http(s) URL of the LibreOutbox API."
        : invalid.has("docsUrl")
          ? "Invalid configuration: LIBREOUTBOX_DOCS_URL must be the absolute http(s) URL of the documentation, or unset."
          : "Invalid configuration: LIBREOUTBOX_MCP_URL must be the absolute http(s) URL of the MCP server, or unset.",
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
  const docs = absoluteUrlSchema.safeParse(
    optional(readMeta(DOCS_URL_META_NAME) ?? process.env.NEXT_PUBLIC_LIBREOUTBOX_DOCS_URL),
  );
  // The server validated the meta value; an invalid build-time fallback uses the API URL instead.
  const mcp = absoluteUrlSchema.safeParse(
    optional(readMeta(MCP_URL_META_NAME) ?? process.env.NEXT_PUBLIC_LIBREOUTBOX_MCP_URL),
  );
  const parsed = runtimeEnvSchema.safeParse({
    apiUrl,
    docsUrl: docs.success ? docs.data : undefined,
    mcpUrl: mcp.success ? mcp.data : undefined,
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
