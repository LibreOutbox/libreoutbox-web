/** Well-known MCP apps whose mark the dashboard ships, so they look right without a `logo_uri`. */
export type KnownClient = "claude" | "cursor" | "copilot" | "windsurf" | "opencode" | "zed";

/**
 * Matched on the exact host of the client ID, never on the self-declared name: the client ID is the
 * URL the server fetched the metadata document from, so only the app's owner controls it. Exact
 * hosts only, because subdomains (such as gist.github.com) may serve content anyone can publish.
 */
const KNOWN_HOSTS: Record<string, KnownClient> = {
  "claude.ai": "claude",
  "anthropic.com": "claude",
  "cursor.com": "cursor",
  "cursor.sh": "cursor",
  "github.com": "copilot",
  "windsurf.com": "windsurf",
  "codeium.com": "windsurf",
  "opencode.ai": "opencode",
  "zed.dev": "zed",
};

/** The well-known app a client ID belongs to, or null. */
export function knownClient(clientId: string | null | undefined): KnownClient | null {
  if (!clientId) {
    return null;
  }

  try {
    const url = new URL(clientId);

    if (url.protocol !== "https:") {
      return null;
    }

    return KNOWN_HOSTS[url.hostname.toLowerCase()] ?? null;
  } catch {
    return null;
  }
}
