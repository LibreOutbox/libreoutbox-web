"use client";

import { Info } from "lucide-react";
import { useState, type ReactNode } from "react";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useCoarsePointer } from "@/hooks/use-coarse-pointer";
import { GLOSSARY, type GlossaryTerm } from "@/lib/glossary";
import { cn } from "@/lib/utils";

type InfoTipProps = {
  /** A glossary entry, or custom content with `children`. */
  term?: GlossaryTerm;
  children?: ReactNode;
  /** Accessible name of the trigger, for example "About audiences". */
  label: string;
  className?: string;
};

const TRIGGER_CLASS =
  "relative inline-flex size-4 shrink-0 items-center justify-center rounded-full align-middle text-muted-foreground outline-none after:absolute after:-inset-3 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring";

/**
 * A small "i" button explaining something that is not self-explanatory. With a mouse or keyboard
 * it is a tooltip (hover, focus or click); on touch screens, which have no hover, it is a popover
 * that opens on tap and closes on a tap outside. The invisible hit area is 40px wide.
 */
export function InfoTip({ term, children, label, className }: InfoTipProps) {
  const [open, setOpen] = useState(false);
  const coarse = useCoarsePointer();
  const content = children ?? (term ? GLOSSARY[term] : null);
  const trigger = (
    <button type="button" aria-label={label} className={cn(TRIGGER_CLASS, className)}>
      <Info className="size-3.5" aria-hidden />
    </button>
  );

  if (coarse) {
    return (
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>{trigger}</PopoverTrigger>
        <PopoverContent className="w-auto max-w-xs p-3 text-xs leading-relaxed">
          {content}
        </PopoverContent>
      </Popover>
    );
  }

  return (
    <Tooltip open={open} onOpenChange={setOpen}>
      <TooltipTrigger
        asChild
        onClick={(event) => {
          // A click opens rather than toggles: hovering already opened it on the way to the click.
          event.preventDefault();
          setOpen(true);
        }}
      >
        {trigger}
      </TooltipTrigger>
      <TooltipContent className="max-w-xs text-left leading-relaxed">{content}</TooltipContent>
    </Tooltip>
  );
}
