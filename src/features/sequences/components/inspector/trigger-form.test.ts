import { describe, expect, it } from "vitest";

import type { Predicate } from "@/lib/predicates/types";
import type { Trigger } from "@/features/sequences/lib/definition";

import { toTrigger } from "./trigger-form";

const SUBSCRIBED: Predicate = { path: "contact.subscribed", op: "eq", value: true };

describe("toTrigger", () => {
  it.each<[string, "EVENT" | "MANUAL", Predicate | null, Trigger]>([
    ["a condition", "EVENT", SUBSCRIBED, { type: "EVENT", event: "a", condition: SUBSCRIBED }],
    ["no conditions", "EVENT", {}, { type: "EVENT", event: "a" }],
    ["unparseable JSON", "EVENT", null, { type: "EVENT", event: "a", condition: {} }],
    ["another trigger type", "MANUAL", SUBSCRIBED, { type: "MANUAL" }],
  ])("given %s, when converting, then returns the trigger", (_name, type, condition, expected) => {
    // WHEN
    const trigger = toTrigger({
      type,
      event: "a",
      cron: "",
      timezone: "UTC",
      audienceId: "",
      condition,
      conditionValid: condition !== null,
    });

    // THEN
    expect(trigger).toEqual(expected);
  });
});
