import type { Metadata, Viewport } from "next";
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
import { headers } from "next/headers";
import type { ReactNode } from "react";

import { ConfigurationError } from "@/components/configuration-error";
import { AppProviders } from "@/components/providers/app-providers";
import { readExposedVersion } from "@/config/exposed-version";
import {
  API_URL_META_NAME,
  DOCS_URL_META_NAME,
  MCP_URL_META_NAME,
  readServerRuntimeEnv,
  type RuntimeEnv,
} from "@/config/runtime-env";
import { VERSION_META_NAME } from "@/lib/dashboard-version";
import { cn } from "@/lib/utils";

import "./globals.css";

export const metadata: Metadata = {
  title: { default: "LibreOutbox", template: "%s · LibreOutbox" },
  description: "Open-source email automation: transactional email, sequences and campaigns.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#16171b" },
  ],
};

type LoadedConfiguration = {
  env: RuntimeEnv | null;
  version: string | null;
  error: string | null;
};

function loadConfiguration(): LoadedConfiguration {
  try {
    return { env: readServerRuntimeEnv(), version: readExposedVersion(), error: null };
  } catch (error) {
    return {
      env: null,
      version: null,
      error: error instanceof Error ? error.message : "Invalid configuration.",
    };
  }
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const { env, version, error } = loadConfiguration();

  return (
    <html
      lang="en"
      className={cn("font-sans", GeistSans.variable, GeistMono.variable)}
      suppressHydrationWarning
    >
      <body>
        {/* Public runtime configuration for the browser (React hoists it into <head>). */}
        {env ? <meta name={API_URL_META_NAME} content={env.apiUrl} /> : null}
        {env?.docsUrl ? <meta name={DOCS_URL_META_NAME} content={env.docsUrl} /> : null}
        {env?.mcpUrl ? <meta name={MCP_URL_META_NAME} content={env.mcpUrl} /> : null}
        {version ? <meta name={VERSION_META_NAME} content={version} /> : null}
        {env ? (
          <AppProviders nonce={nonce}>{children}</AppProviders>
        ) : (
          <ConfigurationError message={error ?? "Invalid configuration."} />
        )}
      </body>
    </html>
  );
}
