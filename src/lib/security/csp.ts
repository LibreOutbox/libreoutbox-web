/**
 * Builds the Content Security Policy. Scripts are locked to a per-request nonce with
 * `strict-dynamic` (Next.js applies the nonce to its own scripts); the API origin is the only
 * extra `connect-src`. Styles allow inline styles because Radix UI, React Flow, CodeMirror and
 * email previews set them; inline styles cannot execute code. `upgrade-insecure-requests` is added
 * only when the API is served over HTTPS: a dashboard on a plain-HTTP network keeps working.
 */
export function buildContentSecurityPolicy(options: {
  nonce: string;
  apiOrigin: string | null;
  isDevelopment: boolean;
}): string {
  const { nonce, apiOrigin, isDevelopment } = options;

  const directives: [string, ...string[]][] = [
    ["default-src", "'self'"],
    [
      "script-src",
      "'self'",
      `'nonce-${nonce}'`,
      "'strict-dynamic'",
      ...(isDevelopment ? ["'unsafe-eval'"] : []),
    ],
    ["style-src", "'self'", "'unsafe-inline'"],
    // Email previews may reference remote images over HTTPS.
    ["img-src", "'self'", "data:", "blob:", "https:"],
    ["font-src", "'self'", "data:"],
    ["connect-src", "'self'", ...(apiOrigin ? [apiOrigin] : []), ...(isDevelopment ? ["ws:"] : [])],
    ["frame-src", "'self'"],
    ["manifest-src", "'self'"],
    ["worker-src", "'self'", "blob:"],
    ["object-src", "'none'"],
    ["base-uri", "'self'"],
    ["form-action", "'self'"],
    ["frame-ancestors", "'none'"],
  ];

  const policy = directives.map((directive) => directive.join(" "));

  if (!isDevelopment && apiOrigin?.startsWith("https:")) {
    policy.push("upgrade-insecure-requests");
  }

  return policy.join("; ");
}

/** 128 bits of randomness, base64-encoded. */
export function createNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);

  return btoa(String.fromCharCode(...bytes));
}

/** Static security headers applied to every response (see next.config.ts). */
export const SECURITY_HEADERS: { key: string; value: string }[] = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
  },
  // Browsers ignore HSTS on plain HTTP. Subdomains are left to the operator: the dashboard may share a
  // domain with sites it does not control.
  { key: "Strict-Transport-Security", value: "max-age=63072000" },
  { key: "X-DNS-Prefetch-Control", value: "off" },
];
