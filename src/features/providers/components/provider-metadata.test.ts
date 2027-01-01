import { Cloud, Mail, Server, SquareTerminal } from "lucide-react";

import { BrevoLogo } from "./brevo-logo";
import { feedbackInstructions, providerMetadata } from "./provider-metadata";
import { ResendLogo } from "./resend-logo";

describe("providerMetadata", () => {
  it.each([
    ["AWS_SES", Cloud],
    ["BREVO", BrevoLogo],
    ["RESEND", ResendLogo],
    ["SMTP", Server],
    ["CONSOLE", SquareTerminal],
    ["SOME_FUTURE_PROVIDER", Mail],
  ])(
    "given the %s provider type, when looking up its logo, then the matching one is used",
    (type, logo) => {
      // WHEN
      const metadata = providerMetadata(type);

      // THEN
      expect(metadata.logo).toBe(logo);
    },
  );
  it.each([
    ["BREVO", "Configure the Brevo webhook"],
    ["AWS_SES", "Connect Amazon SNS"],
    ["RESEND", "Configure the Resend webhook"],
    ["UNKNOWN", "Configure the provider webhook"],
  ])(
    "given provider %s, when reading webhook instructions, then the title is %j",
    (type, title) => {
      // WHEN
      const instructions = feedbackInstructions(type);

      // THEN
      expect(instructions.title).toBe(title);
    },
  );
  it("given SES, when looking up setup guidance, then tracking and retry instructions are available", () => {
    // WHEN
    const metadata = providerMetadata("AWS_SES");

    // THEN
    expect(metadata.trackingHint).toContain("Amazon SNS");
    expect(metadata.feedback?.docsPage).toBe("concepts/providers/aws-ses/");
    expect(metadata.feedback?.steps.length).toBeGreaterThan(0);
    expect(metadata.verifiesFeedback).toBe(true);
  });
});
