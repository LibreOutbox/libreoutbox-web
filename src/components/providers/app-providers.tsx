"use client";

import { ThemeProvider } from "next-themes";
import type { ReactNode } from "react";
import { SWRConfig } from "swr";

import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { isApiError } from "@/lib/api/errors";

function shouldRetry(error: unknown) {
  // Client errors (validation, auth, permissions, not found) will not fix themselves.
  return !(isApiError(error) && error.status >= 400 && error.status < 500);
}

export function AppProviders({ children, nonce }: { children: ReactNode; nonce?: string }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
      nonce={nonce}
    >
      <SWRConfig
        value={{
          revalidateOnFocus: false,
          errorRetryCount: 2,
          onErrorRetry: (error, _key, config, revalidate, { retryCount }) => {
            if (!shouldRetry(error) || retryCount >= (config.errorRetryCount ?? 2)) {
              return;
            }

            setTimeout(
              () => {
                void revalidate({ retryCount });
              },
              2000 * 2 ** retryCount,
            );
          },
        }}
      >
        <TooltipProvider delayDuration={300}>
          {children}
          <Toaster position="bottom-right" richColors closeButton />
        </TooltipProvider>
      </SWRConfig>
    </ThemeProvider>
  );
}
