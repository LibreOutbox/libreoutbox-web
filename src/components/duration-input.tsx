"use client";

import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import {
  DURATION_UNITS,
  toIsoDuration,
  toSimpleDuration,
  type DurationUnit,
} from "@/lib/durations";

type DurationInputProps = {
  id: string;
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
  describedBy?: string;
};

const UNIT_LABELS: Record<DurationUnit, string> = {
  minutes: "minutes",
  hours: "hours",
  days: "days",
  weeks: "weeks",
};

/**
 * Edits an ISO-8601 duration as amount + unit. Durations that mix units (`P1DT2H`) are edited as raw
 * ISO text so nothing is lost.
 */
export function DurationInput({ id, value, onChange, invalid, describedBy }: DurationInputProps) {
  const simple = value ? toSimpleDuration(value) : { value: 1, unit: "days" as const };

  if (!simple) {
    return (
      <Input
        id={id}
        value={value}
        className="font-mono"
        onChange={(event) => {
          onChange(event.target.value.toUpperCase());
        }}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        placeholder="P1DT12H"
      />
    );
  }

  return (
    <div className="flex gap-2">
      <Input
        id={id}
        type="number"
        min={1}
        step={1}
        className="w-28"
        value={value ? simple.value : ""}
        onChange={(event) => {
          const amount = event.target.valueAsNumber;
          onChange(
            Number.isInteger(amount) && amount > 0
              ? toIsoDuration({ value: amount, unit: simple.unit })
              : "",
          );
        }}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
      />
      <NativeSelect
        aria-label="Unit"
        value={simple.unit}
        onChange={(event) => {
          onChange(
            toIsoDuration({ value: simple.value, unit: event.target.value as DurationUnit }),
          );
        }}
      >
        {DURATION_UNITS.map((unit) => (
          <NativeSelectOption key={unit} value={unit}>
            {UNIT_LABELS[unit]}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </div>
  );
}
