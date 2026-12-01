import { Mail, Server, SquareTerminal } from "lucide-react";
import type { ComponentType, SVGProps } from "react";

import { BrevoLogo } from "./brevo-logo";

export type ProviderMetadata = {
  /** Official logo where its licence allows, otherwise a generic icon. */
  logo: ComponentType<SVGProps<SVGSVGElement>>;
};

/**
 * Presentation of each provider type the server reports (`GET /api/v1/providers/types`).
 * A new provider only needs an entry here; unknown types fall back to a generic mail icon.
 */
export const PROVIDER_METADATA: Readonly<Record<string, ProviderMetadata>> = {
  BREVO: { logo: BrevoLogo },
  SMTP: { logo: Server },
  CONSOLE: { logo: SquareTerminal },
};

const FALLBACK: ProviderMetadata = { logo: Mail };

export function providerMetadata(type: string): ProviderMetadata {
  return PROVIDER_METADATA[type] ?? FALLBACK;
}
