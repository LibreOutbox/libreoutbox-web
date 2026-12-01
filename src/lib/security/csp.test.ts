import { buildContentSecurityPolicy, createNonce, SECURITY_HEADERS } from "./csp";

function directive(policy: string, name: string) {
  return policy.split("; ").find((entry) => entry.startsWith(`${name} `) || entry === name);
}

describe("buildContentSecurityPolicy", () => {
  it("given production settings, when building, then scripts need the nonce and only the API origin is reachable", () => {
    // WHEN
    const policy = buildContentSecurityPolicy({
      nonce: "abc123",
      apiOrigin: "https://api.example.com",
      isDevelopment: false,
    });

    // THEN
    expect(directive(policy, "script-src")).toBe(
      "script-src 'self' 'nonce-abc123' 'strict-dynamic'",
    );
    expect(directive(policy, "connect-src")).toBe("connect-src 'self' https://api.example.com");
    expect(directive(policy, "frame-ancestors")).toBe("frame-ancestors 'none'");
    expect(directive(policy, "object-src")).toBe("object-src 'none'");
    expect(directive(policy, "font-src")).toBe("font-src 'self' data:");
    expect(directive(policy, "manifest-src")).toBe("manifest-src 'self'");
    expect(directive(policy, "upgrade-insecure-requests")).toBeDefined();
    expect(policy).not.toContain("unsafe-eval");
  });

  it("given production settings with a plain-HTTP API origin, when building, then requests are not upgraded to HTTPS", () => {
    // WHEN
    const policy = buildContentSecurityPolicy({
      nonce: "n",
      apiOrigin: "http://mail.lan:8080",
      isDevelopment: false,
    });

    // THEN
    expect(directive(policy, "connect-src")).toBe("connect-src 'self' http://mail.lan:8080");
    expect(directive(policy, "upgrade-insecure-requests")).toBeUndefined();
  });

  it("given development settings without an API origin, when building, then eval and websockets are allowed for tooling", () => {
    // WHEN
    const policy = buildContentSecurityPolicy({ nonce: "n", apiOrigin: null, isDevelopment: true });

    // THEN
    expect(directive(policy, "script-src")).toContain("'unsafe-eval'");
    expect(directive(policy, "connect-src")).toBe("connect-src 'self' ws:");
    expect(directive(policy, "upgrade-insecure-requests")).toBeUndefined();
  });
});

describe("SECURITY_HEADERS", () => {
  it("given the static headers, when reading HSTS, then it does not extend to subdomains", () => {
    // WHEN
    const hsts = SECURITY_HEADERS.find((header) => header.key === "Strict-Transport-Security");

    // THEN
    expect(hsts?.value).toBe("max-age=63072000");
  });
});

describe("createNonce", () => {
  it("given two calls, when creating nonces, then they are different base64 strings of 128 bits", () => {
    // WHEN
    const first = createNonce();
    const second = createNonce();

    // THEN
    expect(first).not.toBe(second);
    expect(atob(first)).toHaveLength(16);
  });
});
