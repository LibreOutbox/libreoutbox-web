import { getClientRuntimeEnv } from "@/config/runtime-env";

/**
 * Pages of the documentation site that the dashboard links to, relative to its base URL. The site
 * uses trailing slashes. Keep them in sync with the docs repository (`content/docs`).
 */
export const DOCS_PAGES = {
  home: "introduction/",
  templates: "concepts/templates/",
  layouts: "concepts/templates/layouts/",
  partials: "concepts/templates/partials/",
  templateHelpers: "guides/template-language/",
  personaliseTemplates: "guides/personalise-emails/",
  awsSes: "concepts/providers/aws-ses/",
  brevo: "concepts/providers/brevo/",
  resend: "concepts/providers/resend/",
  upgrades: "self-hosting/backups-and-upgrades/",
  publishPaths: "self-hosting/production/#how-to-publish-the-paths",
} as const;

/** Joins the documentation base URL and a page path; null when no base URL is configured. */
export function joinDocsUrl(base: string | null | undefined, path: string): string | null {
  if (!base) {
    return null;
  }

  const page = path.replace(/^\/+/, "");

  return page ? `${base.replace(/\/+$/, "")}/${page}` : `${base.replace(/\/+$/, "")}/`;
}

function configuredDocsBase(): string | undefined {
  if (typeof document === "undefined") {
    return undefined;
  }

  try {
    return getClientRuntimeEnv().docsUrl;
  } catch {
    return undefined;
  }
}

/**
 * The absolute URL of a documentation page, from the runtime `LIBREOUTBOX_DOCS_URL`. Returns null
 * when it is not configured, so callers hide the link.
 */
export function docsUrl(path: string): string | null {
  return joinDocsUrl(configuredDocsBase(), path);
}
