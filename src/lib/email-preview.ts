/**
 * Prepares rendered email HTML for the sandboxed preview iframe (`sandbox=""`: no scripts, forms,
 * popups, top navigation or same-origin access).
 *
 * A preview never follows a link: opening a one-time link (password reset, sign-in) there would use
 * it up for the real recipient. Every link is made inert before rendering: `href`s are removed and
 * refresh, base and prefetch hints are dropped. The dashboard lists the links outside the frame
 * instead, behind a confirmation.
 *
 * The inner CSP is defence in depth and blocks any network access other than images and fonts.
 */
const PREVIEW_CSP =
  "default-src 'none'; img-src https: data:; style-src 'unsafe-inline'; font-src https: data:; form-action 'none'";

const PREVIEW_HEAD = `<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${PREVIEW_CSP}"><meta name="referrer" content="no-referrer">`;

/** Shown when no HTML parser is available (server rendering); the client renders the real preview. */
const EMPTY_PREVIEW = `<!doctype html><html><head>${PREVIEW_HEAD}</head><body></body></html>`;

const LINK_ATTRIBUTES = ["href", "xlink:href", "ping", "target", "action", "formaction"];

/** Removes every way the document could navigate the frame or prefetch a URL. */
function neutralize(document: Document) {
  document.querySelectorAll("meta[http-equiv], base, link").forEach((element) => {
    element.remove();
  });

  document.querySelectorAll("a, area, form, button, input, svg *").forEach((element) => {
    for (const attribute of LINK_ATTRIBUTES) {
      element.removeAttribute(attribute);
    }
  });
}

/** Lets the email follow a dark colour scheme, like a mail client in dark mode. */
const DARK_SCHEME = '<meta name="color-scheme" content="light dark">';

export function buildPreviewDocument(html: string, options: { dark?: boolean } = {}): string {
  if (typeof DOMParser === "undefined") {
    return EMPTY_PREVIEW;
  }

  const document = new DOMParser().parseFromString(html, "text/html");
  neutralize(document);
  // The policy must come first so it applies to everything after it.
  document.head.insertAdjacentHTML("afterbegin", PREVIEW_HEAD);

  if (options.dark) {
    document.querySelectorAll('meta[name="color-scheme"]').forEach((element) => {
      element.remove();
    });
    document.head.insertAdjacentHTML("beforeend", DARK_SCHEME);
  }

  return `<!doctype html>${document.documentElement.outerHTML}`;
}
