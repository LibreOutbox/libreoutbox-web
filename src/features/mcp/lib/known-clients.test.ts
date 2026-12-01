import { knownClient } from "./known-clients";

describe("knownClient", () => {
  it.each([
    ["https://claude.ai/oauth/mcp-oauth-client-metadata", "claude"],
    ["https://CURSOR.com/oauth/client.json", "cursor"],
    ["https://zed.dev/mcp/client.json", "zed"],
  ])("given the client ID %s, when matched, then it is %s", (clientId, expected) => {
    // WHEN
    const client = knownClient(clientId);

    // THEN
    expect(client).toBe(expected);
  });

  it.each([
    ["a subdomain anyone can publish on", "https://gist.github.com/x/client.json"],
    ["a look-alike host", "https://claude.ai.evil.example/client.json"],
    ["plain HTTP", "http://claude.ai/client.json"],
    ["an unknown app", "https://vscode.dev/oauth/client-metadata.json"],
    ["no client ID", null],
    ["an invalid URL", "not a url"],
  ])("given %s, when matched, then no known app is returned", (_case, clientId) => {
    // WHEN
    const client = knownClient(clientId);

    // THEN
    expect(client).toBeNull();
  });
});
