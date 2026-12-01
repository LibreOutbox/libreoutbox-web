import { autoLayout } from "./auto-layout";
import type { SequenceDefinition } from "./definition";
import { contractExample } from "./fixtures";
import {
  connect,
  definitionToGraph,
  edgeId,
  graphToDefinition,
  renameStep,
  TRIGGER_NODE_ID,
} from "./graph";

describe("definitionToGraph / graphToDefinition", () => {
  it("given the contract example, when converting to a graph and back, then steps, start and settings are preserved", () => {
    // GIVEN
    const definition = contractExample();

    // WHEN
    const back = graphToDefinition(definitionToGraph(definition));

    // THEN
    expect(back.steps).toEqual(definition.steps);
    expect(back.start).toBe("welcome");
    expect(back.trigger).toEqual(definition.trigger);
    expect(back.reentry).toBe("ONCE");
    expect(back.maxLifetime).toBe("P30D");
    expect(back.layout?.welcome).toEqual({ x: 0, y: 0 });
    expect(Object.keys(back.layout ?? {})).toContain(TRIGGER_NODE_ID);
  });

  it("given the contract example, when converting, then one edge exists per branch plus the start edge", () => {
    // WHEN
    const graph = definitionToGraph(contractExample());

    // THEN
    expect(graph.nodes).toHaveLength(8);
    expect(graph.edges).toHaveLength(12);
    expect(graph.edges).toContainEqual(
      expect.objectContaining({ id: edgeId(TRIGGER_NODE_ID, "start"), target: "welcome" }),
    );
    expect(graph.edges).toContainEqual(
      expect.objectContaining({ source: "nudge", sourceHandle: "timedOut", target: "notify" }),
    );
  });

  it("given branches to missing steps and a missing start, when converting, then they are dropped", () => {
    // GIVEN
    const definition: SequenceDefinition = {
      trigger: { type: "MANUAL" },
      start: "ghost",
      reentry: "CONCURRENT",
      maxLifetime: null,
      steps: { wait: { type: "DELAY", duration: "P1D", next: "ghost" } },
    };

    // WHEN
    const back = graphToDefinition(definitionToGraph(definition));

    // THEN
    expect(back).toEqual({
      trigger: { type: "MANUAL" },
      start: null,
      reentry: "CONCURRENT",
      steps: { wait: { type: "DELAY", duration: "P1D" } },
      layout: { wait: { x: 0, y: 160 }, [TRIGGER_NODE_ID]: { x: 0, y: 0 } },
    });
  });

  it("given fractional positions, when converting back, then layout positions are rounded", () => {
    // GIVEN
    const graph = definitionToGraph(contractExample());
    graph.nodes = graph.nodes.map((node) => ({ ...node, position: { x: 10.6, y: 20.2 } }));

    // WHEN
    const back = graphToDefinition(graph);

    // THEN
    expect(back.layout?.end).toEqual({ x: 11, y: 20 });
  });

  it("given a graph without a trigger node, when converting back, then a manual trigger is used", () => {
    // WHEN
    const back = graphToDefinition({
      nodes: [],
      edges: [],
      settings: { reentry: "ONCE", maxLifetime: null },
    });

    // THEN
    expect(back.trigger).toEqual({ type: "MANUAL" });
    expect(back.steps).toEqual({});
  });
});

describe("connect", () => {
  it("given an existing branch edge, when connecting the same handle elsewhere, then it is replaced", () => {
    // GIVEN
    const { edges } = definitionToGraph(contractExample());

    // WHEN
    const updated = connect(edges, "wait", "next", "end");

    // THEN
    expect(updated.filter((edge) => edge.source === "wait")).toEqual([
      expect.objectContaining({ sourceHandle: "next", target: "end" }),
    ]);
    expect(updated).toHaveLength(edges.length);
  });

  it.each([
    ["wait", "next", "wait"],
    ["wait", "next", TRIGGER_NODE_ID],
  ])(
    "given %s.%s to %s, when connecting, then the connection is ignored",
    (source, handle, target) => {
      // GIVEN
      const { edges } = definitionToGraph(contractExample());

      // WHEN
      const updated = connect(edges, source, handle, target);

      // THEN
      expect(updated).toEqual(edges);
    },
  );
});

describe("renameStep", () => {
  it("given a step referenced by edges, when renaming, then the node and all its edges follow", () => {
    // GIVEN
    const graph = definitionToGraph(contractExample());

    // WHEN
    const renamed = renameStep(graph, "end", "finish");
    const back = graphToDefinition({ ...renamed, settings: graph.settings });

    // THEN
    expect(back.steps.finish).toEqual({ type: "EXIT", reason: "done" });
    expect(back.steps.end).toBeUndefined();
    expect(back.steps.welcome).toMatchObject({ failed: "finish", suppressed: "finish" });
    expect(renamed.edges.some((edge) => edge.source === "end" || edge.target === "end")).toBe(
      false,
    );
  });

  it("given the start step, when renaming, then the trigger edge follows", () => {
    // GIVEN
    const graph = definitionToGraph(contractExample());

    // WHEN
    const renamed = renameStep(graph, "welcome", "hello");

    // THEN
    expect(graphToDefinition({ ...renamed, settings: graph.settings }).start).toBe("hello");
  });
});

describe("autoLayout", () => {
  it("given the contract example, when laying out, then the trigger is on top and steps flow downwards", () => {
    // GIVEN
    const { nodes, edges } = definitionToGraph(contractExample());

    // WHEN
    const laidOut = autoLayout(nodes, edges);
    const y = (id: string) => laidOut.find((node) => node.id === id)?.position.y ?? Number.NaN;

    // THEN
    expect(y(TRIGGER_NODE_ID)).toBeLessThan(y("welcome"));
    expect(y("welcome")).toBeLessThan(y("wait"));
    expect(y("wait")).toBeLessThan(y("check"));
    expect(
      new Set(laidOut.map((node) => `${String(node.position.x)},${String(node.position.y)}`)).size,
    ).toBe(laidOut.length);
  });
});
