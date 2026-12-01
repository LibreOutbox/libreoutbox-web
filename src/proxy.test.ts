import { NextRequest } from "next/server";

import { proxy } from "./proxy";

describe("proxy", () => {
  it("given a page request, when proxied, then a nonce CSP allowing the API origin is set on request and response", () => {
    // GIVEN
    vi.stubEnv("LIBREOUTBOX_API_URL", "https://api.example.com");
    const request = new NextRequest("https://app.example.com/contacts");

    // WHEN
    const response = proxy(request);

    // THEN
    const policy = response.headers.get("Content-Security-Policy") ?? "";
    expect(policy).toMatch(/script-src 'self' 'nonce-[A-Za-z0-9+/=]+' 'strict-dynamic'/);
    expect(policy).toContain("connect-src 'self' https://api.example.com");
    expect(response.headers.get("x-middleware-request-x-nonce")).toBeTruthy();
  });

  it("given a missing API URL, when proxied, then the CSP still applies without an API origin", () => {
    // GIVEN
    vi.stubEnv("LIBREOUTBOX_API_URL", "");
    vi.stubEnv("NEXT_PUBLIC_LIBREOUTBOX_API_URL", "");

    // WHEN
    const response = proxy(new NextRequest("https://app.example.com/"));

    // THEN
    expect(response.headers.get("Content-Security-Policy")).toContain("connect-src 'self'");
  });
});
