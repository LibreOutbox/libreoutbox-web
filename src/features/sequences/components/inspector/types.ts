import type { StepConfig } from "@/features/sequences/lib/definition";

export type StepFormProps<T extends StepConfig["type"]> = {
  config: Extract<StepConfig, { type: T }>;
  onChange: (config: StepConfig) => void;
};
