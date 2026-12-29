import {
  branchesOf,
  createStepConfig,
  defaultDefinition,
  getBranchTarget,
  STEP_TYPES,
  stripBranches,
  uniqueStepKey,
  validateStepKey,
} from "./definition";
import { summarizeStep, summarizeTrigger } from "./summaries";
import { validateDefinition } from "./validation";

describe("sequence definition helpers", () => {
  it.each([
    ["SEND_EMAIL", ["next", "failed", "suppressed"]],
    ["DELAY", ["next"]],
    ["WAIT_FOR_EVENT", ["received", "timedOut"]],
    ["CONDITION", ["yes", "no"]],
    ["WEBHOOK", ["next", "failed"]],
    ["UPDATE_CONTACT", ["next"]],
    ["EXIT", []],
  ] as const)("given %s, when listing branches, then they are %j", (type, branches) => {
    // WHEN
    const result = branchesOf(type);

    // THEN
    expect(result).toEqual(branches);
  });

  it("given a step with branches, when stripping, then only the configuration remains", () => {
    // WHEN
    const config = stripBranches({
      type: "SEND_EMAIL",
      template: "welcome",
      next: "a",
      failed: "b",
    });

    // THEN
    expect(config).toEqual({ type: "SEND_EMAIL", template: "welcome" });
  });

  it.each([
    [{ type: "DELAY" as const, duration: "P1D", next: "x" }, "next", "x"],
    [{ type: "DELAY" as const, duration: "P1D", next: "" }, "next", undefined],
    [{ type: "DELAY" as const, duration: "P1D" }, "next", undefined],
  ])("given %j, when reading the %s branch, then returns %j", (step, branch, target) => {
    // WHEN
    const result = getBranchTarget(step, branch as "next");

    // THEN
    expect(result).toBe(target);
  });

  it("given existing keys, when generating keys, then they are unique and readable", () => {
    // WHEN
    const keys = [
      uniqueStepKey("DELAY", []),
      uniqueStepKey("DELAY", ["delay"]),
      uniqueStepKey("DELAY", ["delay", "delay_2"]),
    ];

    // THEN
    expect(keys).toEqual(["delay", "delay_2", "delay_3"]);
  });

  it.each([
    ["welcome", [], null],
    ["welcome", ["welcome"], "Another step already uses this key."],
    ["Step", [], "Use lowercase letters"],
    ["has space", [], "Use lowercase letters"],
    ["-step", [], "Use lowercase letters"],
    ["a".repeat(65), [], "Use lowercase letters"],
    ["a".repeat(64), [], null],
  ])(
    "given the key %j and others %j, when validating, then returns %j",
    (key, others, expected) => {
      // WHEN
      const result = validateStepKey(key, others);

      // THEN
      if (expected === null) {
        expect(result).toBeNull();
      } else {
        expect(result).toContain(expected);
      }
    },
  );

  it("given every step type, when creating defaults, then the type is kept and a summary exists", () => {
    // WHEN
    const summaries = STEP_TYPES.map((type) => summarizeStep(createStepConfig(type)));

    // THEN
    expect(summaries).toEqual([
      "Choose a template",
      "Wait 1 day",
      "Choose an event",
      "No conditions yet",
      "Choose an endpoint",
      "No changes yet",
      "Reason: done",
    ]);
  });

  it("given the default definition, when validating, then it is valid", () => {
    // WHEN
    const issues = validateDefinition(
      defaultDefinition({ type: "EVENT", event: "user.signed_up" }),
    );

    // THEN
    expect(issues).toEqual([]);
  });
});

describe("summaries", () => {
  it.each([
    [{ type: "SEND_EMAIL" as const, template: "welcome" }, "Template welcome"],
    [
      { type: "WAIT_FOR_EVENT" as const, event: "plan.upgraded", timeout: "P7D" },
      "plan.upgraded · up to 7 days",
    ],
    [
      {
        type: "CONDITION" as const,
        condition: { path: "contact.attributes.plan", op: "eq" as const, value: "pro" },
      },
      'contact.attributes.plan equals "pro"',
    ],
    [
      {
        type: "CONDITION" as const,
        condition: {
          all: [
            { path: "a.b", op: "exists" as const },
            { path: "c", op: "exists" as const },
          ],
        },
      },
      "2 conditions",
    ],
    [{ type: "CONDITION" as const, condition: { weird: 1 } as never }, "Custom condition"],
    [
      { type: "CONDITION" as const, condition: { path: "contact.email", op: "exists" as const } },
      "contact.email exists",
    ],
    [{ type: "WEBHOOK" as const, webhook: "crm", method: "PUT" as const }, "PUT crm"],
    [
      { type: "UPDATE_CONTACT" as const, attributes: { a: 1 }, subscribed: false },
      "Set 1 attribute, unsubscribe",
    ],
    [
      { type: "UPDATE_CONTACT" as const, attributes: { a: 1, b: 2 }, subscribed: true },
      "Set 2 attributes, subscribe",
    ],
    [{ type: "EXIT" as const }, "End the run"],
  ])("given %j, when summarising, then returns %j", (step, expected) => {
    // WHEN
    const summary = summarizeStep(step);

    // THEN
    expect(summary).toBe(expected);
  });

  it.each([
    [{ type: "EVENT" as const, event: "order.completed" }, "When order.completed is tracked"],
    [
      {
        type: "EVENT" as const,
        event: "order.completed",
        condition: { path: "contact.subscribed", op: "eq" as const, value: true },
      },
      "When order.completed is tracked · contact.subscribed equals true",
    ],
    [{ type: "EVENT" as const, event: "" }, "Choose an event"],
    [{ type: "MANUAL" as const }, "Started from the API or dashboard"],
    [
      { type: "SCHEDULE" as const, cron: "0 0 9 * * MON", timezone: "Europe/Berlin" },
      "0 0 9 * * MON (Europe/Berlin)",
    ],
    [{ type: "SCHEDULE" as const, cron: "", timezone: "" }, "No schedule (UTC)"],
  ])("given the trigger %j, when summarising, then returns %j", (trigger, expected) => {
    // WHEN
    const summary = summarizeTrigger(trigger);

    // THEN
    expect(summary).toBe(expected);
  });
});
