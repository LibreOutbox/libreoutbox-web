"use client";

import { useId, useState } from "react";

import { InfoTip } from "@/components/info-tip";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

import type { ProviderType } from "../api/providers";
import { ProviderLogo } from "./provider-logo";

type ProviderTypePickerProps = {
  providerTypes: readonly ProviderType[];
  onChoose: (type: string) => void;
};

function describeProviderType(providerType: ProviderType): string {
  if (providerType.feedbackSupported) {
    return "Reports deliveries, bounces, complaints, opens and clicks.";
  }

  return providerType.developmentOnly
    ? "Logs emails in the server output instead of sending them."
    : "Delivery equals submission; bounces only when the server rejects a recipient.";
}

/**
 * Radio group of the provider types. Each option is a label for its radio; the info button sits
 * next to the label (never inside it), so no interactive element is nested in another.
 */
export function ProviderTypePicker({ providerTypes, onChoose }: ProviderTypePickerProps) {
  const id = useId();
  const [selected, setSelected] = useState("");

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();

        if (selected) {
          onChoose(selected);
        }
      }}
    >
      <RadioGroup
        aria-label="Provider"
        value={selected}
        onValueChange={setSelected}
        className="gap-2 py-2"
      >
        {providerTypes.map((option) => {
          const itemId = `${id}-${option.type}`;

          return (
            <div
              key={option.type}
              className="relative flex items-start gap-3 rounded-lg border p-3 transition-colors hover:bg-muted has-[[data-state=checked]]:border-foreground/50 has-[[data-state=checked]]:bg-muted/60"
            >
              <RadioGroupItem
                id={itemId}
                value={option.type}
                aria-describedby={`${itemId}-description`}
                className="mt-2"
              />
              <ProviderLogo type={option.type} />
              <div className="grid min-w-0 flex-1 gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Label
                    htmlFor={itemId}
                    className="cursor-pointer font-medium after:absolute after:inset-0"
                  >
                    {option.displayName}
                  </Label>
                  {option.developmentOnly ? (
                    <span className="relative z-10 inline-flex items-center gap-1">
                      <Badge variant="outline" className="font-normal">
                        Development only
                      </Badge>
                      <InfoTip term="developmentOnly" label="About development-only providers" />
                    </span>
                  ) : null}
                </div>
                <p id={`${itemId}-description`} className="text-xs text-muted-foreground">
                  {describeProviderType(option)}
                </p>
              </div>
            </div>
          );
        })}
      </RadioGroup>
      <DialogFooter className="pt-4">
        <Button type="submit" disabled={!selected}>
          Continue
        </Button>
      </DialogFooter>
    </form>
  );
}
