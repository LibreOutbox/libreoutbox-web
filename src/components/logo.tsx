import Image from "next/image";

import { cn } from "@/lib/utils";

/** Rendered sizes of the mascot, in CSS pixels. */
export const LOGO_SIZES = { xs: 20, sm: 24, md: 28, lg: 36, xl: 48 } as const;

export type LogoSize = keyof typeof LOGO_SIZES;

/** Served by the `src/app/icon.svg` metadata route, the same file the docs portal uses. */
const LOGO_SRC = "/icon.svg";

type LogoProps = {
  size?: LogoSize;
  /** Accessible name; pass `""` when visible text next to the logo already names the product. */
  alt?: string;
  className?: string;
};

/** The LibreOutbox mascot. */
export function Logo({ size = "md", alt = "LibreOutbox", className }: LogoProps) {
  const pixels = LOGO_SIZES[size];

  return (
    <Image
      src={LOGO_SRC}
      alt={alt}
      width={pixels}
      height={pixels}
      loading="eager"
      draggable={false}
      className={cn("shrink-0 select-none", className)}
    />
  );
}
