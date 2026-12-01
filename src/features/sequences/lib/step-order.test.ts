import { defaultDefinition, type SequenceDefinition } from "./definition";
import { TRIGGER_HANDLE, TRIGGER_NODE_ID } from "./graph";
import { appendSlot, orderStepKeys } from "./step-order";

function definition(
  steps: SequenceDefinition["steps"],
  start: string | null = "a",
): SequenceDefinition {
  return { ...defaultDefinition(), start, steps };
}

describe("step order", () => {
  it("given branches and an unreachable step, when ordering, then reachable steps come first, depth-first by branch order", () => {
    // GIVEN
    const sequence = definition({
      orphan: { type: "EXIT" },
      a: { type: "CONDITION", condition: {}, yes: "b", no: "c" },
      c: { type: "EXIT" },
      b: { type: "DELAY", duration: "P1D", next: "c" },
    });

    // WHEN
    const order = orderStepKeys(sequence);

    // THEN
    expect(order).toEqual(["a", "b", "c", "orphan"]);
  });

  it("given a loop, when ordering, then every step appears once", () => {
    // GIVEN
    const sequence = definition({
      a: { type: "DELAY", duration: "P1D", next: "b" },
      b: { type: "WAIT_FOR_EVENT", event: "x", timeout: "P1D", received: "a" },
    });

    // WHEN
    const order = orderStepKeys(sequence);

    // THEN
    expect(order).toEqual(["a", "b"]);
  });

  it.each([
    ["no start step", definition({ a: { type: "EXIT" } }, null), TRIGGER_NODE_ID, TRIGGER_HANDLE],
    [
      "a missing start step",
      definition({ a: { type: "EXIT" } }, "gone"),
      TRIGGER_NODE_ID,
      TRIGGER_HANDLE,
    ],
    [
      "a free first branch on the last step",
      definition({ a: { type: "DELAY", duration: "P1D" } }),
      "a",
      "next",
    ],
  ])(
    "given %s, when appending, then the new step is attached there",
    (_, sequence, source, handle) => {
      // WHEN
      const slot = appendSlot(sequence);

      // THEN
      expect(slot).toEqual({ source, handle });
    },
  );

  it.each([
    [
      "a new sequence whose start step ends the run",
      definition({ exit: { type: "EXIT" } }, "exit"),
      { source: TRIGGER_NODE_ID, handle: TRIGGER_HANDLE, before: "exit" },
    ],
    [
      "a last step that ends the run",
      definition({ a: { type: "DELAY", duration: "P1D", next: "b" }, b: { type: "EXIT" } }),
      { source: "a", handle: "next", before: "b" },
    ],
  ])(
    "given %s, when appending, then the new step is inserted in front of it",
    (_, sequence, expected) => {
      // WHEN
      const slot = appendSlot(sequence);

      // THEN
      expect(slot).toEqual(expected);
    },
  );

  it.each([
    [
      "the last step's first branch is taken",
      definition({ a: { type: "WAIT_FOR_EVENT", event: "x", timeout: "P1D", received: "a" } }),
    ],
  ])("given %s, when appending, then the new step stays unattached", (_, sequence) => {
    // WHEN
    const slot = appendSlot(sequence);

    // THEN
    expect(slot).toBeNull();
  });
});
