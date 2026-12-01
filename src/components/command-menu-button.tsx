"use client";

import { useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandInput, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

type CommandMenuButtonProps = {
  label: string;
  icon: ReactNode;
  searchPlaceholder: string;
  emptyText: string;
  /**
   * The menu's groups and items. `choose(action)` closes the menu and then runs the action, so the
   * action may move the focus (for example back into an editor).
   */
  children: (choose: (action: () => void) => void) => ReactNode;
  /** Shown under the list, for example a documentation link. */
  footer?: ReactNode;
  disabled?: boolean;
  /** Hides the label on narrow screens (it stays the accessible name). */
  compact?: boolean;
  className?: string;
};

/** A toolbar button opening a searchable command list (cmdk) in a popover. */
export function CommandMenuButton({
  label,
  icon,
  searchPlaceholder,
  emptyText,
  children,
  footer,
  disabled,
  compact,
  className,
}: CommandMenuButtonProps) {
  const [open, setOpen] = useState(false);
  const [chosen, setChosen] = useState(false);

  function choose(action: () => void) {
    setChosen(true);
    setOpen(false);
    // After the popover has closed, so the action can take the focus.
    requestAnimationFrame(action);
  }

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setChosen(false);
        setOpen(next);
      }}
    >
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled}
          aria-label={compact ? label : undefined}
          className={className}
        >
          {icon}
          <span className={cn(compact && "max-sm:sr-only")}>{label}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-[min(26rem,calc(100vw-2rem))] p-0"
        onCloseAutoFocus={(event) => {
          if (chosen) {
            event.preventDefault();
          }
        }}
      >
        <Command label={label}>
          <CommandInput placeholder={searchPlaceholder} aria-label={searchPlaceholder} />
          <CommandList className="max-h-[min(24rem,60svh)]">
            <CommandEmpty>{emptyText}</CommandEmpty>
            {children(choose)}
          </CommandList>
        </Command>
        {footer ? <div className="border-t px-3 py-2 text-xs">{footer}</div> : null}
      </PopoverContent>
    </Popover>
  );
}
