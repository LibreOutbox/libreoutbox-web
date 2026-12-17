import { isExpectedRedirect, mcpUrl } from "./redirect";
import { describeScope, groupScopes, scopeActionLabel } from "./scopes";

describe("isExpectedRedirect", () => {
  const expected = "https://claude.ai/api/mcp/auth_callback";

  it.each([
    ["https://claude.ai/api/mcp/auth_callback?code=c&state=s&iss=x", true],
    ["https://claude.ai/api/mcp/auth_callback?error=access_denied", true],
    ["https://evil.example/api/mcp/auth_callback?code=c", false],
    ["https://claude.ai/other?code=c", false],
    ["http://claude.ai/api/mcp/auth_callback?code=c", false],
    ["https://user:pw@claude.ai/api/mcp/auth_callback", false],
    ["javascript:alert(1)", false],
    ["not a url", false],
  ])("given %s, when validating, then returns %s", (returned, valid) => {
    // WHEN
    const result = isExpectedRedirect(returned, expected);

    // THEN
    expect(result).toBe(valid);
  });

  it("given a loopback client, when the returned URL matches host and port, then it is accepted", () => {
    // WHEN
    const result = isExpectedRedirect(
      "http://127.0.0.1:33418/callback?code=x",
      "http://127.0.0.1:33418/callback",
    );

    // THEN
    expect(result).toBe(true);
  });

  it("given a custom scheme client, when matching, then scheme, host and path are compared", () => {
    // WHEN
    const result = isExpectedRedirect("cursor://oauth/callback?code=x", "cursor://oauth/callback");

    // THEN
    expect(result).toBe(true);
  });
});

describe("scopes", () => {
  it("given known and unknown scopes, when describing, then plain language or the fallback is used", () => {
    // WHEN
    const results = [
      describeScope("contacts:read"),
      describeScope("x:y", "Server text"),
      describeScope("x:z"),
    ];

    // THEN
    expect(results).toEqual([
      "See contacts, their attributes, activity and suppressions",
      "Server text",
      "x:z",
    ]);
  });

  it("given scopes, when grouping, then they are grouped by area in order", () => {
    // WHEN
    const groups = groupScopes(["contacts:read", "contacts:write", "messages:send"]);

    // THEN
    expect(groups).toEqual([
      { area: "contacts", scopes: ["contacts:read", "contacts:write"] },
      { area: "messages", scopes: ["messages:send"] },
    ]);
  });

  it.each([
    ["contacts:read", "View"],
    ["contacts:write", "Edit"],
    ["campaigns:launch", "Launch"],
    ["providers:manage", "Manage"],
    ["events:write", "Track"],
    ["stats:export", "Export"],
    ["odd", "Odd"],
  ])("given %s, when labelling the action, then returns %s", (scope, label) => {
    // WHEN
    const result = scopeActionLabel(scope);

    // THEN
    expect(result).toBe(label);
  });

  it("given the public base URL, when building the MCP URL, then /mcp is appended", () => {
    // WHEN
    const url = mcpUrl("https://api.example.com/");

    // THEN
    expect(url).toBe("https://api.example.com/mcp");
  });

  it("given a configured MCP URL, when building the MCP URL, then it is used as is", () => {
    // WHEN
    const url = mcpUrl("https://api.example.com", "https://mcp.example.com");

    // THEN
    expect(url).toBe("https://mcp.example.com");
  });
});
