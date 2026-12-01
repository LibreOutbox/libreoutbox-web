"use client";

import Link from "next/link";

import { StandaloneScreen } from "@/components/standalone-screen";
import { Button } from "@/components/ui/button";

/** Last-resort error boundary for pages; the error itself is not shown (it may hold details). */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  const digest =
    error instanceof Error && "digest" in error && typeof error.digest === "string"
      ? error.digest
      : null;

  return (
    <StandaloneScreen>
      <div className="flex max-w-sm flex-col items-center gap-4 text-center">
        <h1 className="text-xl font-semibold">Something went wrong</h1>
        <p className="text-sm text-muted-foreground">
          The page could not be displayed. Try again, or go back to the dashboard.
        </p>
        {digest ? (
          <p className="font-mono text-xs text-muted-foreground">Reference: {digest}</p>
        ) : null}
        <div className="flex flex-wrap justify-center gap-2">
          <Button onClick={retry}>Try again</Button>
          <Button asChild variant="outline">
            <Link href="/">Back to the dashboard</Link>
          </Button>
        </div>
      </div>
    </StandaloneScreen>
  );
}
