import { branchesOf, getBranchTarget, type Step, type SequenceDefinition } from "./definition";
import { TRIGGER_HANDLE, TRIGGER_NODE_ID } from "./graph";

/** Steps reachable from the start, depth-first, following branches in their display order. */
function reachableStepKeys(definition: SequenceDefinition): string[] {
  const ordered: string[] = [];
  const seen = new Set<string>();
  const pending = definition.start ? [definition.start] : [];

  while (pending.length > 0) {
    const key = pending.pop() ?? "";
    const step: Step | undefined = definition.steps[key];

    if (!step || seen.has(key)) {
      continue;
    }

    seen.add(key);
    ordered.push(key);

    const targets = branchesOf(step.type)
      .map((branch) => getBranchTarget(step, branch))
      .filter((target): target is string => Boolean(target));

    // The stack is last-in first-out: push in reverse so the first branch is visited first.
    pending.push(...targets.reverse());
  }

  return ordered;
}

/**
 * Step keys in reading order for the phone step list: the reachable steps depth-first from the
 * start, then the steps nothing reaches (in definition order).
 */
export function orderStepKeys(definition: SequenceDefinition): string[] {
  const reachable = reachableStepKeys(definition);
  const seen = new Set(reachable);

  return [...reachable, ...Object.keys(definition.steps).filter((key) => !seen.has(key))];
}

/**
 * Where a new step goes: the branch that points at it (`source`, `handle`) and, when it is inserted
 * in front of an existing step, that step (`before`), which the new step's first branch continues to.
 */
export type BranchSlot = { source: string; handle: string; before?: string };

/** The branch (or the trigger's start) that leads to `key`, searched from the end of `order`. */
function incomingSlot(
  definition: SequenceDefinition,
  key: string,
  order: readonly string[],
): BranchSlot | null {
  if (definition.start === key) {
    return { source: TRIGGER_NODE_ID, handle: TRIGGER_HANDLE };
  }

  for (const source of [...order].reverse()) {
    const step = definition.steps[source];
    const handle = step
      ? branchesOf(step.type).find((branch) => getBranchTarget(step, branch) === key)
      : undefined;

    if (handle) {
      return { source, handle };
    }
  }

  return null;
}

/**
 * Where a step added from the step list or palette is attached: as the start step when there is
 * none; in front of the last reachable step when that step ends the run (so a new sequence's
 * `exit` step stays reachable); otherwise to the first branch of the last reachable step when
 * that branch is still free.
 */
export function appendSlot(definition: SequenceDefinition): BranchSlot | null {
  if (!definition.start || !definition.steps[definition.start]) {
    return { source: TRIGGER_NODE_ID, handle: TRIGGER_HANDLE };
  }

  const order = reachableStepKeys(definition);
  const last = order.at(-1);
  const step = last ? definition.steps[last] : undefined;

  if (last && step?.type === "EXIT") {
    const incoming = incomingSlot(definition, last, order);

    return incoming ? { ...incoming, before: last } : null;
  }

  const branch = step ? branchesOf(step.type)[0] : undefined;

  if (!last || !step || !branch || getBranchTarget(step, branch)) {
    return null;
  }

  return { source: last, handle: branch };
}
