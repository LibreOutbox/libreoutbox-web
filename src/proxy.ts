import { NextResponse, type NextRequest } from "next/server";

import { readServerRuntimeEnv, toOrigin } from "@/config/runtime-env";
import { buildContentSecurityPolicy, createNonce } from "@/lib/security/csp";

function resolveApiOrigin(): string | null {
  try {
    return toOrigin(readServerRuntimeEnv().apiUrl);
  } catch {
    // The root layout reports the misconfiguration; the CSP simply does not allow an API origin.
    return null;
  }
}

/** Adds a per-request nonce-based Content Security Policy (read at runtime, so it follows LIBREOUTBOX_API_URL). */
export function proxy(request: NextRequest) {
  const nonce = createNonce();
  const policy = buildContentSecurityPolicy({
    nonce,
    apiOrigin: resolveApiOrigin(),
    isDevelopment: process.env.NODE_ENV === "development",
  });

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", policy);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", policy);

  return response;
}

export const config = {
  matcher: [
    {
      // Static files (metadata icons, the web manifest, public/) need no nonce or CSP.
      source:
        "/((?!api|_next/static|_next/image|favicon.ico|icon.svg|apple-icon.png|manifest.webmanifest|icons/|licenses/|robots.txt).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
