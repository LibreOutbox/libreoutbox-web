import { STEP_KEY } from "@/lib/key-format";
import type { Predicate } from "@/lib/predicates/types";

/** Sequence definition JSON from the API contract. */
export const STEP_TYPES = [
  "SEND_EMAIL",
  "DELAY",
  "WAIT_FOR_EVENT",
  "CONDITION",
  "WEBHOOK",
  "UPDATE_CONTACT",
  "EXIT",
] as const;
export type StepType = (typeof STEP_TYPES)[number];

export const REENTRY_MODES = ["ONCE", "AFTER_COMPLETION", "CONCURRENT"] as const;
export type ReentryMode = (typeof REENTRY_MODES)[number];

export const TRIGGER_TYPES = ["EVENT", "MANUAL", "SCHEDULE"] as const;
export type TriggerType = (typeof TRIGGER_TYPES)[number];

export const WEBHOOK_METHODS = ["POST", "PUT", "PATCH"] as const;
export type WebhookMethod = (typeof WEBHOOK_METHODS)[number];

export type Trigger =
  | {
      type: "EVENT";
      event: string;
      /** Only matching events start a run; missing starts one for every event. */
      condition?: Predicate;
    }
  | { type: "MANUAL" }
  | { type: "SCHEDULE"; cron: string; timezone: string; audienceId?: string | null };

export type SendEmailStep = {
  type: "SEND_EMAIL";
  template: string;
  next?: string;
  failed?: string;
  suppressed?: string;
};
export type DelayStep = { type: "DELAY"; duration: string; next?: string };
export type WaitForEventStep = {
  type: "WAIT_FOR_EVENT";
  event: string;
  timeout: string;
  received?: string;
  timedOut?: string;
};
export type ConditionStep = { type: "CONDITION"; condition: Predicate; yes?: string; no?: string };
export type WebhookStep = {
  type: "WEBHOOK";
  webhook: string;
  method: WebhookMethod;
  next?: string;
  failed?: string;
};
export type UpdateContactStep = {
  type: "UPDATE_CONTACT";
  attributes: Record<string, unknown>;
  subscribed: boolean | null;
  next?: string;
};
export type ExitStep = { type: "EXIT"; reason?: string };

export type Step =
  | SendEmailStep
  | DelayStep
  | WaitForEventStep
  | ConditionStep
  | WebhookStep
  | UpdateContactStep
  | ExitStep;

export type Position = { x: number; y: number };

export type SequenceDefinition = {
  trigger: Trigger;
  start: string | null;
  reentry: ReentryMode;
  maxLifetime?: string | null;
  steps: Record<string, Step>;
  layout?: Record<string, Position>;
};

/** Branch fields per step type, in display order. A missing branch ends the run. */
export const STEP_BRANCHES = {
  SEND_EMAIL: ["next", "failed", "suppressed"],
  DELAY: ["next"],
  WAIT_FOR_EVENT: ["received", "timedOut"],
  CONDITION: ["yes", "no"],
  WEBHOOK: ["next", "failed"],
  UPDATE_CONTACT: ["next"],
  EXIT: [],
} as const satisfies Record<StepType, readonly string[]>;

export type BranchName = (typeof STEP_BRANCHES)[StepType][number];

export const BRANCH_LABELS: Record<BranchName, string> = {
  next: "next",
  failed: "failed",
  suppressed: "suppressed",
  received: "received",
  timedOut: "timed out",
  yes: "yes",
  no: "no",
};

export function branchesOf(type: StepType): readonly BranchName[] {
  return STEP_BRANCHES[type];
}

/** A step without its branch fields (what the inspector edits). */
type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

export type StepConfig = DistributiveOmit<Step, BranchName>;

export function stripBranches(step: Step): StepConfig {
  const branches = new Set<string>(branchesOf(step.type));

  return Object.fromEntries(
    Object.entries(step).filter(([field]) => !branches.has(field)),
  ) as StepConfig;
}

export function getBranchTarget(step: Step, branch: BranchName): string | undefined {
  const value = (step as Record<string, unknown>)[branch];

  return typeof value === "string" && value.length > 0 ? value : undefined;
}

/** Default configuration for a newly added step. */
export function createStepConfig(type: StepType): StepConfig {
  switch (type) {
    case "SEND_EMAIL":
      return { type, template: "" };
    case "DELAY":
      return { type, duration: "P1D" };
    case "WAIT_FOR_EVENT":
      return { type, event: "", timeout: "P7D" };
    case "CONDITION":
      return { type, condition: {} };
    case "WEBHOOK":
      return { type, webhook: "", method: "POST" };
    case "UPDATE_CONTACT":
      return { type, attributes: {}, subscribed: null };
    case "EXIT":
      return { type, reason: "done" };
  }
}

/** The server's step key pattern (lowercase, see `STEP_KEY` in `@/lib/key-format`). */
export const STEP_KEY_PATTERN = STEP_KEY.pattern;

const KEY_PREFIXES: Record<StepType, string> = {
  SEND_EMAIL: "send_email",
  DELAY: "delay",
  WAIT_FOR_EVENT: "wait_for_event",
  CONDITION: "condition",
  WEBHOOK: "webhook",
  UPDATE_CONTACT: "update_contact",
  EXIT: "exit",
};

/** A readable key that is not used yet (`delay`, `delay_2`, ...). */
export function uniqueStepKey(type: StepType, existing: Iterable<string>): string {
  const taken = new Set(existing);
  const base = KEY_PREFIXES[type];

  if (!taken.has(base)) {
    return base;
  }

  let index = 2;

  while (taken.has(`${base}_${String(index)}`)) {
    index += 1;
  }

  return `${base}_${String(index)}`;
}

/** Validates a step key for rename: format and uniqueness. Returns an error message or null. */
export function validateStepKey(key: string, otherKeys: Iterable<string>): string | null {
  if (!STEP_KEY_PATTERN.test(key)) {
    return STEP_KEY.rule;
  }

  return new Set(otherKeys).has(key) ? "Another step already uses this key." : null;
}

export function defaultDefinition(trigger: Trigger = { type: "MANUAL" }): SequenceDefinition {
  return {
    trigger,
    start: "exit",
    reentry: "ONCE",
    maxLifetime: "P30D",
    steps: { exit: { type: "EXIT", reason: "done" } },
    layout: { exit: { x: 0, y: 160 } },
  };
}
