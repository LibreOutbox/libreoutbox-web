import type { NextConfig } from "next";

import { SECURITY_HEADERS } from "./src/lib/security/csp";

const nextConfig: NextConfig = {
  output: "standalone",
  reactCompiler: true,
  poweredByHeader: false,
  // The only next/image source is the SVG logo, which is served as is. Without the optimizer there is
  // no /_next/image endpoint, and the server never writes an image cache (the container runs with a
  // read-only file system).
  images: { unoptimized: true },
  headers: () =>
    Promise.resolve([
      { source: "/(.*)", headers: SECURITY_HEADERS },
      // Invitation links carry a secret token, and the sign-in and sign-up pages carry it in their
      // returnTo link: keep it out of the Referer header and caches.
      ...["/invitations/:path*", "/login", "/signup"].map((source) => ({
        source,
        headers: [
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "Cache-Control", value: "no-store" },
        ],
      })),
    ]),
};

export default nextConfig;
