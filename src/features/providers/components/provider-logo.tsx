import { cn } from "@/lib/utils";

import { providerMetadata } from "./provider-metadata";

/** The provider's logo in a small tile; decorative, the provider name is always shown next to it. */
export function ProviderLogo({ type, className }: { type: string; className?: string }) {
  const Logo = providerMetadata(type).logo;

  return (
    <span
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-md border bg-background text-foreground",
        className,
      )}
    >
      <Logo className="size-4" aria-hidden />
    </span>
  );
}
