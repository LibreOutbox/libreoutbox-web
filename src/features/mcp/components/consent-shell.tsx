import type { ReactNode } from "react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Wordmark } from "@/components/wordmark";

type ConsentShellProps = {
  title: ReactNode;
  description?: ReactNode;
  /** Shown above the title (the app's logo next to LibreOutbox's). */
  media?: ReactNode;
  children: ReactNode;
};

/**
 * Centered, compact card of the OAuth consent page (outside the dashboard shell), below the
 * LibreOutbox wordmark. The card does not clip its content so the consent buttons can stick to the
 * bottom of a phone screen.
 */
export function ConsentShell({ title, description, media, children }: ConsentShellProps) {
  return (
    <main className="flex min-h-svh flex-col items-center justify-start gap-4 bg-canvas px-4 py-6 sm:justify-center sm:gap-6 sm:py-10">
      <Wordmark size="md" />
      <Card className="w-full max-w-lg overflow-visible max-sm:[--card-spacing:--spacing(4)]">
        <CardHeader className="justify-items-center gap-1.5 text-center">
          {media ? <div className="mb-2 flex justify-center">{media}</div> : null}
          <CardTitle className="text-lg leading-snug font-semibold text-balance">{title}</CardTitle>
          {description ? <CardDescription>{description}</CardDescription> : null}
        </CardHeader>
        <CardContent>{children}</CardContent>
      </Card>
    </main>
  );
}
