/**
 * Validates the URL returned by the consent decision before the browser navigates to it: it must
 * point to the same redirect URI the authorization request named (same scheme, host, port and path;
 * only the query with code, state and iss may differ). The consent page navigates to nothing else.
 */
export function isExpectedRedirect(returned: string, expected: string): boolean {
  let actual: URL;
  let target: URL;

  try {
    actual = new URL(returned);
    target = new URL(expected);
  } catch {
    return false;
  }

  if (["javascript:", "data:", "vbscript:", "file:", "blob:"].includes(actual.protocol)) {
    return false;
  }

  return (
    actual.protocol === target.protocol &&
    actual.host === target.host &&
    actual.pathname === target.pathname &&
    actual.username === "" &&
    actual.password === ""
  );
}

/**
 * The MCP server URL users paste into their assistant: the configured one when MCP has its own host,
 * otherwise `<public base URL>/mcp`.
 */
export function mcpUrl(publicBaseUrl: string, configured?: string): string {
  return configured ?? `${publicBaseUrl.replace(/\/+$/, "")}/mcp`;
}

export const CONSENT_ERRORS: Record<string, { title: string; description: string }> = {
  invalid_request: {
    title: "The connection request is invalid",
    description:
      "The app sent an incomplete or malformed authorization request. Start the connection again from the app.",
  },
  invalid_client: {
    title: "Unknown app",
    description:
      "LibreOutbox could not verify the app: its client ID must be the HTTPS address of a client metadata document that this server can read. Remove and re-add the connector in the app.",
  },
  invalid_redirect_uri: {
    title: "Unexpected return address",
    description:
      "The app asked to return to an address its client metadata document does not list. For your safety the request was stopped.",
  },
};
