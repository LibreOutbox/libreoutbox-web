import { z } from "zod";

import { EVENT_NAME } from "@/lib/key-format";
import { resourceKeySchema } from "@/lib/resource-key";

import { defaultDefinition, type Trigger } from "../lib/definition";
import type { SequenceInput } from "../api/sequences";

export const newSequenceSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required.").max(100, "Use at most 100 characters."),
    key: resourceKeySchema,
    description: z.string().max(1000, "Use at most 1000 characters."),
    triggerType: z.enum(["EVENT", "MANUAL", "SCHEDULE"]),
    event: z.string().trim(),
  })
  .superRefine((values, context) => {
    if (values.triggerType === "EVENT") {
      const message = !values.event
        ? "Enter the event that starts the sequence."
        : EVENT_NAME.pattern.test(values.event)
          ? null
          : EVENT_NAME.rule;

      if (message) {
        context.addIssue({ code: "custom", path: ["event"], message });
      }
    }
  });

export type NewSequenceValues = z.infer<typeof newSequenceSchema>;

export function toNewSequenceInput(values: NewSequenceValues, timezone: string): SequenceInput {
  const trigger: Trigger =
    values.triggerType === "EVENT"
      ? { type: "EVENT", event: values.event }
      : values.triggerType === "SCHEDULE"
        ? { type: "SCHEDULE", cron: "0 0 9 * * MON", timezone, audienceId: null }
        : { type: "MANUAL" };

  return {
    key: values.key,
    name: values.name,
    description: values.description.trim() || null,
    definition: defaultDefinition(trigger),
  };
}
