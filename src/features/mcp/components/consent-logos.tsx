import { Logo } from "@/components/logo";

import { ClientLogo } from "./client-logo";

type ConsentLogosProps = {
  clientId?: string | null;
  logoUri?: string | null;
};

/** The app's logo connected to the LibreOutbox mascot, at the top of the consent card. */
export function ConsentLogos({ clientId, logoUri }: ConsentLogosProps) {
  return (
    <div className="flex items-center" aria-hidden>
      <ClientLogo clientId={clientId} logoUri={logoUri} size="lg" />
      <span className="flex w-12 items-center justify-center gap-1">
        <span className="size-1 rounded-full bg-muted-foreground/40" />
        <span className="size-1 rounded-full bg-muted-foreground/60" />
        <span className="size-1 rounded-full bg-muted-foreground/40" />
      </span>
      <span className="flex size-12 shrink-0 items-center justify-center rounded-xl border bg-background">
        <Logo size="lg" alt="" />
      </span>
    </div>
  );
}
