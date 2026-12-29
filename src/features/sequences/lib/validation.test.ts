import type { Step, SequenceDefinition } from "./definition";
import { contractExample } from "./fixtures";
import {
  findInstantCycles,
  fromServerErrors,
  hasErrors,
  reachableSteps,
  validateDefinition,
} from "./validation";

function withSteps(
  steps: Record<string, Step>,
  start: string | null = Object.keys(steps)[0] ?? null,
): SequenceDefinition {
  return { trigger: { type: "MANUAL" }, start, reentry: "ONCE", steps };
}

function messages(definition: SequenceDefinition) {
  return validateDefinition(definition).map((problem) => problem.message);
}

describe("validateDefinition", () => {
  it("given the contract example, when validating, then there are no issues", () => {
    // WHEN
    const issues = validateDefinition(contractExample());

    // THEN
    expect(issues).toEqual([]);
  });

  it("given no start step, when validating, then the trigger connection is required and nothing counts as unreachable", () => {
    // WHEN
    const issues = validateDefinition(withSteps({ end: { type: "EXIT" } }, null));

    // THEN
    expect(issues).toEqual([
      { path: "start", message: "Connect the trigger to the first step.", severity: "error" },
    ]);
  });

  it("given a start step that does not exist, when validating, then it is reported", () => {
    // WHEN
    const result = messages(withSteps({ end: { type: "EXIT" } }, "ghost"));

    // THEN
    expect(result).toContain('The start step "ghost" does not exist.');
  });

  it("given no steps, when validating, then at least one step is required", () => {
    // WHEN
    const result = messages(withSteps({}, null));

    // THEN
    expect(result).toContain("Add at least one step.");
  });

  it("given a branch to a missing step, when validating, then the branch is reported on its step", () => {
    // WHEN
    const issues = validateDefinition(
      withSteps({ wait: { type: "DELAY", duration: "P1D", next: "ghost" } }),
    );

    // THEN
    expect(issues).toContainEqual({
      path: "steps.wait.next",
      message: 'The "next" branch points to a missing step "ghost".',
      stepKey: "wait",
      severity: "error",
    });
  });

  it("given a step nobody points to, when validating, then it is unreachable", () => {
    // WHEN
    const issues = validateDefinition(
      withSteps({ first: { type: "EXIT" }, orphan: { type: "EXIT" } }, "first"),
    );

    // THEN
    expect(issues).toEqual([
      {
        path: "steps.orphan",
        message: "This step is never reached from the start step.",
        stepKey: "orphan",
        severity: "error",
      },
    ]);
  });

  it("given a loop without a wait, when validating, then the loop is reported", () => {
    // GIVEN
    const definition = withSteps({
      send: { type: "SEND_EMAIL", template: "t", next: "check" },
      check: {
        type: "CONDITION",
        condition: { path: "contact.subscribed", op: "eq", value: true },
        yes: "send",
        no: "end",
      },
      end: { type: "EXIT" },
    });

    // WHEN
    const result = messages(definition);

    // THEN
    expect(result).toContain("Loop without a delay or wait: send → check → send.");
  });

  it("given a loop with a delay, when validating, then it is allowed", () => {
    // GIVEN
    const definition = withSteps({
      send: { type: "SEND_EMAIL", template: "t", next: "wait" },
      wait: { type: "DELAY", duration: "P7D", next: "check" },
      check: {
        type: "CONDITION",
        condition: { path: "contact.subscribed", op: "eq", value: true },
        yes: "send",
        no: "end",
      },
      end: { type: "EXIT" },
    });

    // WHEN
    const issues = validateDefinition(definition);

    // THEN
    expect(issues).toEqual([]);
  });

  it("given a self-loop, when finding instant cycles, then it is found once", () => {
    // WHEN
    const cycles = findInstantCycles(
      withSteps({
        spin: { type: "UPDATE_CONTACT", attributes: { a: 1 }, subscribed: null, next: "spin" },
      }),
    );

    // THEN
    expect(cycles).toEqual([["spin"]]);
  });

  it.each<[string, Step, string]>([
    ["send email without template", { type: "SEND_EMAIL", template: " " }, "Choose a template."],
    [
      "delay with invalid duration",
      { type: "DELAY", duration: "2 days" },
      "Enter a positive ISO-8601 duration, for example P1D.",
    ],
    [
      "delay of zero",
      { type: "DELAY", duration: "PT0M" },
      "Enter a positive ISO-8601 duration, for example P1D.",
    ],
    [
      "wait without event",
      { type: "WAIT_FOR_EVENT", event: "", timeout: "P1D" },
      "Choose the event to wait for.",
    ],
    [
      "wait with bad timeout",
      { type: "WAIT_FOR_EVENT", event: "x", timeout: "" },
      "Enter a positive timeout, for example P7D.",
    ],
    ["empty condition", { type: "CONDITION", condition: {} }, "Add at least one condition."],
    [
      "condition with bad path",
      { type: "CONDITION", condition: { path: "contact.phone", op: "eq", value: "1" } },
      "Unknown field.",
    ],
    [
      "unsupported condition",
      { type: "CONDITION", condition: { xor: [] } as never },
      "Unsupported predicate keys: xor.",
    ],
    [
      "webhook without endpoint",
      { type: "WEBHOOK", webhook: "", method: "POST" },
      "Choose a webhook endpoint.",
    ],
    [
      "webhook with GET",
      { type: "WEBHOOK", webhook: "crm", method: "GET" as never },
      "Use POST, PUT or PATCH.",
    ],
  ])("given a %s, when validating, then it reports %j", (_name, step, message) => {
    // WHEN
    const issues = validateDefinition(withSteps({ only: step }));

    // THEN
    expect(issues).toContainEqual(
      expect.objectContaining({ stepKey: "only", message, severity: "error" }),
    );
  });

  it.each<[string, Step, string]>([
    [
      "update contact without changes",
      { type: "UPDATE_CONTACT", attributes: {}, subscribed: null },
      "This step changes nothing yet.",
    ],
    [
      "wait for a reserved event",
      { type: "WAIT_FOR_EVENT", event: "contact.created", timeout: "P1D" },
      "This reserved event is never tracked by applications.",
    ],
  ])("given a %s, when validating, then it only warns", (_name, step, message) => {
    // WHEN
    const issues = validateDefinition(withSteps({ only: step }));

    // THEN
    expect(issues).toEqual([expect.objectContaining({ message, severity: "warning" })]);
    expect(hasErrors(issues)).toBe(false);
  });

  it.each<[SequenceDefinition["trigger"], string]>([
    [{ type: "EVENT", event: "" }, "The trigger needs an event name."],
    [{ type: "EVENT", event: "a", condition: {} }, "Add at least one condition."],
    [
      { type: "EVENT", event: "a", condition: { path: "run.data.x", op: "exists" } },
      "Run data is not available here.",
    ],
    [{ type: "SCHEDULE", cron: "0 9 * * *", timezone: "UTC" }, "Use 6 fields"],
    [
      { type: "SCHEDULE", cron: "0 0 9 * * *", timezone: "Nowhere/City" },
      "Choose a valid timezone for the schedule.",
    ],
  ])("given the trigger %j, when validating, then it reports %j", (trigger, message) => {
    // WHEN
    const issues = validateDefinition({ ...contractExample(), trigger });

    // THEN
    expect(issues.map((problem) => problem.message).join("\n")).toContain(message);
  });

  it("given an event trigger with a valid condition, when validating, then it is accepted", () => {
    // GIVEN
    const trigger: SequenceDefinition["trigger"] = {
      type: "EVENT",
      event: "user.signed_up",
      condition: {
        all: [
          { path: "contact.subscribed", op: "eq", value: true },
          { path: "event.data.plan", op: "eq", value: "pro" },
        ],
      },
    };

    // WHEN
    const issues = validateDefinition({ ...contractExample(), trigger });

    // THEN
    expect(hasErrors(issues)).toBe(false);
  });

  it("given an invalid max lifetime, reentry and key, when validating, then each is reported", () => {
    // GIVEN
    const definition = {
      ...withSteps({ Bad: { type: "EXIT" } }),
      maxLifetime: "forever",
      reentry: "SOMETIMES" as never,
    };

    // WHEN
    const result = messages(definition);

    // THEN
    expect(result).toEqual(
      expect.arrayContaining([
        "Choose ONCE, AFTER_COMPLETION or CONCURRENT.",
        "Enter a positive ISO-8601 duration, for example P30D.",
        "Step keys: Use lowercase letters, digits, - and _, starting with a letter or digit (max 64).",
      ]),
    );
  });
});

describe("reachableSteps", () => {
  it("given the contract example, when walking from the start, then every step is reached", () => {
    // WHEN
    const reached = reachableSteps(contractExample());

    // THEN
    expect([...reached].sort()).toEqual([
      "check",
      "end",
      "notify",
      "nudge",
      "thanks",
      "wait",
      "welcome",
    ]);
  });
});

describe("fromServerErrors", () => {
  it("given server paths, when mapping, then step keys are extracted", () => {
    // WHEN
    const issues = fromServerErrors([
      { path: "steps.welcome.template", message: "unknown template" },
      { path: "definition.steps[nudge].timeout", message: "too long" },
      { path: "trigger.event", message: "required" },
    ]);

    // THEN
    expect(issues.map((problem) => problem.stepKey)).toEqual(["welcome", "nudge", undefined]);
    expect(issues.every((problem) => problem.severity === "error")).toBe(true);
  });
});
