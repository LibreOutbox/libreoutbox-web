import { manrope } from "@/lib/fonts";
import { cn } from "@/lib/utils";

import { Logo, type LogoSize } from "./logo";

export type WordmarkSize = "sm" | "md" | "lg";

const SIZES: Record<WordmarkSize, { logo: LogoSize; text: string; gap: string }> = {
  sm: { logo: "sm", text: "text-[0.95rem]", gap: "gap-1.5" },
  md: { logo: "md", text: "text-lg", gap: "gap-2" },
  lg: { logo: "lg", text: "text-xl", gap: "gap-2" },
};

type WordmarkProps = {
  size?: WordmarkSize;
  /** Only the mascot (named "LibreOutbox" for assistive technology), for narrow places. */
  markOnly?: boolean;
  className?: string;
};

/** The LibreOutbox mascot followed by the product name in Manrope Bold, as on the docs portal. */
export function Wordmark({ size = "md", markOnly = false, className }: WordmarkProps) {
  const { logo, text, gap } = SIZES[size];

  if (markOnly) {
    return <Logo size={logo} className={className} />;
  }

  return (
    <span
      className={cn(
        "inline-flex items-center leading-none tracking-tight text-foreground",
        gap,
        text,
        className,
      )}
    >
      <Logo size={logo} alt="" />
      <span className={manrope.className}>LibreOutbox</span>
    </span>
  );
}
