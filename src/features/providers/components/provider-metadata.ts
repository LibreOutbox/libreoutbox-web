import { Cloud, Mail, Server, SquareTerminal } from "lucide-react";
import type { ComponentType, SVGProps } from "react";

import {
  AWS_SES,
  BREVO,
  GENERIC,
  RESEND,
  type FeedbackInstructions,
} from "../lib/feedback-instructions";
import { BrevoLogo } from "./brevo-logo";
import { ResendLogo } from "./resend-logo";

export type SettingOption = {
  value: string;
  label: string;
  /** What choosing this value implies. */
  description: string;
};

export type ProviderMetadata = {
  trackingHint?: string;
  /** The type always verifies feedback itself (signed notifications), not only through the secret URL. */
  verifiesFeedback?: boolean;
  feedback?: FeedbackInstructions;
  /** What each value of an ENUM setting means, by setting name; without it raw values are shown. */
  options?: Readonly<Record<string, readonly SettingOption[]>>;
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
  RESEND: {
    logo: ResendLogo,
    trackingHint:
      "Resend turns tracking on or off per domain, not per email. If LibreOutbox tracks, turn off open and click tracking for your domain in Resend to avoid a second pixel and double-redirected links. If Resend tracks, turn both on there and set up the feedback webhook.",
    feedback: RESEND,
    verifiesFeedback: true,
    options: {
      sendingMode: [
        {
          value: "SINGLE",
          label: "One request per email (recommended)",
          description:
            "Safest: Resend prevents duplicates for 24 hours. Slower: its default limit allows about 10 emails per second, so 10,000 emails take about 17 minutes.",
        },
        {
          value: "BATCH",
          label: "Up to 100 emails per request",
          description:
            "Much faster, for large campaigns. If Resend's reply to a batch is lost, some of its emails can, rarely, be sent twice.",
        },
      ],
    },
  },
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
