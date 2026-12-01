import { ExternalLink } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * Opens a dashboard page in a new tab, for creating a prerequisite (a template, an audience, ...)
 * without leaving a half-filled form. Pair it with {@link useRefetchOnFocus} on the picker so the
 * new resource shows up when the user comes back.
 */
export function NewTabLink({
  href,
  children,
  className,
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "inline-flex items-center gap-1 underline underline-offset-4 hover:text-foreground",
        className,
      )}
    >
      {children}
      <ExternalLink className="size-3" aria-hidden />
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  );
}
