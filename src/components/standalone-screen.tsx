import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

import { Wordmark } from "./wordmark";

type StandaloneScreenProps = {
  children: ReactNode;
  className?: string;
};

/**
 * Full-page layout for screens outside the app shell (sign-in, setup, not found, errors): the
 * wordmark centred above the content, on the canvas background.
 */
export function StandaloneScreen({ children, className }: StandaloneScreenProps) {
  return (
    <main
      className={cn(
        "flex min-h-svh flex-col items-center justify-center gap-6 bg-canvas px-4 py-8 sm:p-6",
        className,
      )}
    >
      <Wordmark size="lg" />
      {children}
    </main>
  );
}
