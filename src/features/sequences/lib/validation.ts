import { validateCron } from "@/lib/cron";
import { isValidDuration } from "@/lib/durations";
import type { PathScope } from "@/lib/predicates/paths";
import { STEP_KEY } from "@/lib/key-format";
import { predicateToTree, UnsupportedPredicateError } from "@/lib/predicates/tree";
import { validatePredicateTree } from "@/lib/predicates/validation";
import { isValidTimezone } from "@/lib/timezones";

import {
  branchesOf,
  getBranchTarget,
  REENTRY_MODES,
  STEP_KEY_PATTERN,
  WEBHOOK_METHODS,
  type Step,
  type SequenceDefinition,
} from "./definition";

export type ValidationIssue = {
  /** JSON-path-like location, for example `steps.welcome.template`. */
  path: string;
  message: string;
  /** The step the issue belongs to (to highlight the node), if any. */
  stepKey?: string;
  severity: "error" | "warning";
};

const RESERVED_EVENT_PREFIXES = ["email.", "contact.", "system."];
const WAIT_STEP_TYPES = new Set<Step["type"]>(["DELAY", "WAIT_FOR_EVENT"]);

function issue(
  path: string,
  message: string,
  stepKey?: string,
  severity: ValidationIssue["severity"] = "error",
): ValidationIssue {
  return stepKey ? { path, message, stepKey, severity } : { path, message, severity };
}

function validateTrigger(definition: SequenceDefinition): ValidationIssue[] {
  const { trigger } = definition;

  switch (trigger.type) {
    case "EVENT":
      return [
        ...(trigger.event.trim()
          ? []
          : [issue("trigger.event", "The trigger needs an event name.")]),
        ...(trigger.condition
          ? validateCondition("trigger.condition", trigger.condition, ["contact", "event"])
          : []),
      ];
    case "MANUAL":
      return [];
    case "SCHEDULE": {
      const issues: ValidationIssue[] = [];
      const cronError = validateCron(trigger.cron);

      if (cronError) {
        issues.push(issue("trigger.cron", cronError));
      }

      if (!isValidTimezone(trigger.timezone)) {
        issues.push(issue("trigger.timezone", "Choose a valid timezone for the schedule."));
      }

      return issues;
    }
  }
}

function validateCondition(
  path: string,
  condition: unknown,
  scopes: readonly PathScope[],
  key?: string,
): ValidationIssue[] {
  try {
    const tree = predicateToTree(condition as never);

    if (tree.children.length === 0) {
      return [issue(path, "Add at least one condition.", key)];
    }

    return validatePredicateTree(tree, scopes).map((problem) => issue(path, problem.message, key));
  } catch (error) {
    return [
      issue(
        path,
        error instanceof UnsupportedPredicateError ? error.message : "Invalid condition.",
        key,
      ),
    ];
  }
}

function validateStepFields(key: string, step: Step): ValidationIssue[] {
  const at = (field: string) => `steps.${key}.${field}`;

  switch (step.type) {
    case "SEND_EMAIL":
      return step.template.trim() ? [] : [issue(at("template"), "Choose a template.", key)];
    case "DELAY":
      return isValidDuration(step.duration)
        ? []
        : [issue(at("duration"), "Enter a positive ISO-8601 duration, for example P1D.", key)];
    case "WAIT_FOR_EVENT": {
      const issues: ValidationIssue[] = [];

      if (!step.event.trim()) {
        issues.push(issue(at("event"), "Choose the event to wait for.", key));
      } else if (
        RESERVED_EVENT_PREFIXES.some((prefix) => step.event.startsWith(prefix)) &&
        !step.event.startsWith("email.")
      ) {
        issues.push(
          issue(
            at("event"),
            "This reserved event is never tracked by applications.",
            key,
            "warning",
          ),
        );
      }

      if (!isValidDuration(step.timeout)) {
        issues.push(issue(at("timeout"), "Enter a positive timeout, for example P7D.", key));
      }

      return issues;
    }
    case "CONDITION":
      return validateCondition(at("condition"), step.condition, ["contact", "event", "run"], key);
    case "WEBHOOK": {
      const issues: ValidationIssue[] = [];

      if (!step.webhook.trim()) {
        issues.push(issue(at("webhook"), "Choose a webhook endpoint.", key));
      }

      if (!(WEBHOOK_METHODS as readonly string[]).includes(step.method)) {
        issues.push(issue(at("method"), "Use POST, PUT or PATCH.", key));
      }

      return issues;
    }
    case "UPDATE_CONTACT":
      return Object.keys(step.attributes).length === 0 && step.subscribed === null
        ? [issue(at("attributes"), "This step changes nothing yet.", key, "warning")]
        : [];
    case "EXIT":
      return [];
  }
}

/** Steps reachable from `start` by following branches. */
export function reachableSteps(definition: SequenceDefinition): Set<string> {
  const reached = new Set<string>();
  const queue = definition.start && definition.steps[definition.start] ? [definition.start] : [];

  while (queue.length > 0) {
    const key = queue.shift();
    const step = key === undefined ? undefined : definition.steps[key];

    if (key === undefined || !step || reached.has(key)) {
      continue;
    }

    reached.add(key);

    for (const branch of branchesOf(step.type)) {
      const target = getBranchTarget(step, branch);

      if (target && definition.steps[target] && !reached.has(target)) {
        queue.push(target);
      }
    }
  }

  return reached;
}

/**
 * Finds cycles that contain no DELAY or WAIT_FOR_EVENT step. Such a loop would re-run instantly
 * (for example sending the same email forever). Returns one representative cycle per loop.
 */
export function findInstantCycles(definition: SequenceDefinition): string[][] {
  const cycles: string[][] = [];
  const state = new Map<string, "visiting" | "done">();
  const stack: string[] = [];
  const reported = new Set<string>();

  function visit(key: string) {
    state.set(key, "visiting");
    stack.push(key);
    const step = definition.steps[key];

    for (const branch of step ? branchesOf(step.type) : []) {
      const target = step ? getBranchTarget(step, branch) : undefined;

      if (!target || !definition.steps[target]) {
        continue;
      }

      if (state.get(target) === "visiting") {
        const cycle = stack.slice(stack.indexOf(target));
        const id = [...cycle].sort().join(",");
        const waits = cycle.some((member) => {
          const memberStep = definition.steps[member];

          return memberStep !== undefined && WAIT_STEP_TYPES.has(memberStep.type);
        });

        if (!waits && !reported.has(id)) {
          reported.add(id);
          cycles.push(cycle);
        }
      } else if (!state.has(target)) {
        visit(target);
      }
    }

    stack.pop();
    state.set(key, "done");
  }

  for (const key of Object.keys(definition.steps)) {
    if (!state.has(key)) {
      visit(key);
    }
  }

  return cycles;
}

/**
 * Client-side validation mirroring the contract: trigger, start step, unique well-formed keys,
 * existing branch targets, reachable steps, required fields and durations. The server's
 * `POST /v1/sequences/validate` remains the authority.
 */
export function validateDefinition(definition: SequenceDefinition): ValidationIssue[] {
  const issues: ValidationIssue[] = [...validateTrigger(definition)];
  const keys = Object.keys(definition.steps);

  if (keys.length === 0) {
    issues.push(issue("steps", "Add at least one step."));
  }

  if (!definition.start) {
    issues.push(issue("start", "Connect the trigger to the first step."));
  } else if (!definition.steps[definition.start]) {
    issues.push(issue("start", `The start step "${definition.start}" does not exist.`));
  }

  if (!(REENTRY_MODES as readonly string[]).includes(definition.reentry)) {
    issues.push(issue("reentry", "Choose ONCE, AFTER_COMPLETION or CONCURRENT."));
  }

  if (definition.maxLifetime && !isValidDuration(definition.maxLifetime)) {
    issues.push(issue("maxLifetime", "Enter a positive ISO-8601 duration, for example P30D."));
  }

  const reachable = reachableSteps(definition);

  for (const [key, step] of Object.entries(definition.steps)) {
    if (!STEP_KEY_PATTERN.test(key)) {
      issues.push(issue(`steps.${key}`, `Step keys: ${STEP_KEY.rule}`, key));
    }

    issues.push(...validateStepFields(key, step));

    for (const branch of branchesOf(step.type)) {
      const target = getBranchTarget(step, branch);

      if (target && !definition.steps[target]) {
        issues.push(
          issue(
            `steps.${key}.${branch}`,
            `The "${branch}" branch points to a missing step "${target}".`,
            key,
          ),
        );
      }
    }

    if (definition.start && definition.steps[definition.start] && !reachable.has(key)) {
      issues.push(issue(`steps.${key}`, "This step is never reached from the start step.", key));
    }
  }

  for (const cycle of findInstantCycles(definition)) {
    const first = cycle[0];
    issues.push(
      issue(
        `steps.${first ?? ""}`,
        `Loop without a delay or wait: ${[...cycle, first].join(" → ")}.`,
        first,
      ),
    );
  }

  return issues;
}

export function hasErrors(issues: readonly ValidationIssue[]): boolean {
  return issues.some((candidate) => candidate.severity === "error");
}

/** Maps server validation errors (`{path, message}`) to issues, attributing them to steps where possible. */
export function fromServerErrors(
  errors: readonly { path: string; message: string }[],
): ValidationIssue[] {
  return errors.map(({ path, message }) => {
    const match = /^(?:definition\.)?steps[.[]"?([^.\]"]+)/.exec(path);

    return issue(path, message, match?.[1]);
  });
}
