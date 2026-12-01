"use client";

import { ToggleGroup as ToggleGroupPrimitive } from "radix-ui";
import type { ReactNode } from "react";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

export type SegmentedOption = {
  value: string;
  label: ReactNode;
  /** Explains the option on hover and keyboard focus. */
  tooltip?: ReactNode;
  /**
   * Shown dimmed and not selectable, but still focusable so its tooltip can say why (a disabled
   * button gets no hover or focus events).
   */
  unavailable?: boolean;
};

type SegmentedControlProps = {
  options: readonly SegmentedOption[];
  value: string;
  onValueChange: (value: string) => void;
  disabled?: boolean;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  className?: string;
  /** Classes for every segment, for example equal widths. */
  itemClassName?: string;
};

/**
 * A compact single choice shown as joined segments (a radio group for assistive technology): arrow
 * keys move between segments, Space or Enter selects. Exactly one segment is always selected.
 */
export function SegmentedControl({
  options,
  value,
  onValueChange,
  disabled,
  className,
  itemClassName,
  ...aria
}: SegmentedControlProps) {
  return (
    <ToggleGroupPrimitive.Root
      type="single"
      value={value}
      disabled={disabled}
      onValueChange={(next) => {
        const option = options.find((candidate) => candidate.value === next);

        if (option && !option.unavailable) {
          onValueChange(next);
        }
      }}
      className={cn(
        "inline-flex w-fit shrink-0 items-center gap-0.5 rounded-lg bg-muted p-0.5",
        disabled && "opacity-60",
        className,
      )}
      {...aria}
    >
      {options.map((option) => {
        const item = (
          <ToggleGroupPrimitive.Item
            key={option.value}
            value={option.value}
            aria-disabled={option.unavailable || undefined}
            data-unavailable={option.unavailable || undefined}
            className={cn(
              "inline-flex h-7 items-center justify-center rounded-md px-2.5 text-xs font-medium whitespace-nowrap text-muted-foreground transition-[color,background-color,box-shadow] outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none max-md:h-9",
              // aria-checked, not data-state: a tooltip trigger replaces data-state with its own open state.
              "aria-checked:bg-background aria-checked:text-foreground aria-checked:shadow-xs dark:aria-checked:bg-input",
              "data-unavailable:cursor-not-allowed data-unavailable:text-muted-foreground/50 data-unavailable:hover:text-muted-foreground/50",
              itemClassName,
            )}
          >
            {option.label}
          </ToggleGroupPrimitive.Item>
        );

        if (!option.tooltip) {
          return item;
        }

        return (
          <Tooltip key={option.value}>
            <TooltipTrigger asChild>{item}</TooltipTrigger>
            <TooltipContent>{option.tooltip}</TooltipContent>
          </Tooltip>
        );
      })}
    </ToggleGroupPrimitive.Root>
  );
}
