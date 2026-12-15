import { Cloud, Mail, Server, SquareTerminal } from "lucide-react";
import type { ComponentType, SVGProps } from "react";

import { AWS_SES, BREVO, GENERIC, type FeedbackInstructions } from "../lib/feedback-instructions";
import { BrevoLogo } from "./brevo-logo";

export type ProviderMetadata = {
  trackingHint?: string;
  /** The type always verifies feedback itself (signed notifications), not only through the secret URL. */
  verifiesFeedback?: boolean;
  feedback?: FeedbackInstructions;
  /** Official logo where its licence allows, otherwise a generic icon. */
  logo: ComponentType<SVGProps<SVGSVGElement>>;
};

/**
 * Presentation of each provider type the server reports (`GET /api/v1/providers/types`).
 * A new provider only needs an entry here; unknown types fall back to a generic mail icon.
 */
export const PROVIDER_METADATA: Readonly<Record<string, ProviderMetadata>> = {
  AWS_SES: {
    logo: Cloud,
    trackingHint:
      "LibreOutbox turns Amazon SES's own open and click tracking on or off for each email to match this choice. Connect Amazon SNS to receive events in either case.",
    feedback: AWS_SES,
    verifiesFeedback: true,
  },
  BREVO: { logo: BrevoLogo, feedback: BREVO },
  SMTP: { logo: Server },
  CONSOLE: { logo: SquareTerminal },
};

const FALLBACK: ProviderMetadata = { logo: Mail };

export function providerMetadata(type: string): ProviderMetadata {
  return PROVIDER_METADATA[type] ?? FALLBACK;
}

export function feedbackInstructions(type: string): FeedbackInstructions {
  return providerMetadata(type).feedback ?? GENERIC;
}
