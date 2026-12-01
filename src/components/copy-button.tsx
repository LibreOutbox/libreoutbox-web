"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

type CopyButtonProps = {
  value: string;
  label?: string;
  variant?: "outline" | "ghost" | "secondary";
  size?: "sm" | "icon-sm" | "default";
};

export function CopyButton({
  value,
  label = "Copy",
  variant = "outline",
  size = "sm",
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.success("Copied to clipboard");
      setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch {
      toast.error("Could not copy. Select the text and copy it manually.");
    }
  }

  const Icon = copied ? Check : Copy;
  const iconOnly = size === "icon-sm";

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      onClick={() => void copy()}
      aria-label={iconOnly ? label : undefined}
    >
      <Icon data-icon={iconOnly ? undefined : "inline-start"} aria-hidden />
      {iconOnly ? null : copied ? "Copied" : label}
    </Button>
  );
}
