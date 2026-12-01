import { Mail, Server, SquareTerminal } from "lucide-react";

import { BrevoLogo } from "./brevo-logo";
import { providerMetadata } from "./provider-metadata";

describe("providerMetadata", () => {
  it.each([
    ["BREVO", BrevoLogo],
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
});
