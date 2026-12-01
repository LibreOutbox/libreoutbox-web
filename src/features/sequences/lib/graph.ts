import type { Edge, Node } from "@xyflow/react";

import {
  branchesOf,
  getBranchTarget,
  stripBranches,
  type BranchName,
  type Position,
  type ReentryMode,
  type Step,
  type StepConfig,
  type Trigger,
  type SequenceDefinition,
} from "./definition";

export const TRIGGER_NODE_ID = "__trigger__";
export const TRIGGER_HANDLE = "start";

export type StepNodeData = { kind: "step"; key: string; step: StepConfig };
export type TriggerNodeData = { kind: "trigger"; trigger: Trigger };

export type StepNode = Node<StepNodeData, StepConfig["type"]>;
export type TriggerNode = Node<TriggerNodeData, "TRIGGER">;
export type SequenceNode = StepNode | TriggerNode;
export type SequenceEdge = Edge;

export type SequenceSettings = { reentry: ReentryMode; maxLifetime: string | null };

export type SequenceGraph = {
  nodes: SequenceNode[];
  edges: SequenceEdge[];
  settings: SequenceSettings;
};

const DEFAULT_TRIGGER_POSITION: Position = { x: 0, y: 0 };

export function edgeId(source: string, handle: string) {
  return `${source}:${handle}`;
}

export function isStepNode(node: SequenceNode): node is StepNode {
  return node.data.kind === "step";
}

function makeEdge(source: string, sourceHandle: string, target: string): SequenceEdge {
  return { id: edgeId(source, sourceHandle), source, sourceHandle, target, type: "smoothstep" };
}

/**
 * Converts a definition to React Flow nodes and edges. The trigger is a node whose single output
 * is the start step; each branch field becomes an edge from the branch handle. References to
 * missing steps are dropped from the graph (validation reports them before conversion).
 */
export function definitionToGraph(definition: SequenceDefinition): SequenceGraph {
  const layout = definition.layout ?? {};
  const keys = Object.keys(definition.steps);
  const triggerNode: TriggerNode = {
    id: TRIGGER_NODE_ID,
    type: "TRIGGER",
    position: layout[TRIGGER_NODE_ID] ?? DEFAULT_TRIGGER_POSITION,
    data: { kind: "trigger", trigger: definition.trigger },
    deletable: false,
  };

  const stepNodes: StepNode[] = keys.map((key, index) => {
    const step = definition.steps[key] as Step;

    return {
      id: key,
      type: step.type,
      position: layout[key] ?? { x: 0, y: 160 * (index + 1) },
      data: { kind: "step", key, step: stripBranches(step) },
    };
  });

  const edges: SequenceEdge[] = [];

  if (definition.start && definition.steps[definition.start]) {
    edges.push(makeEdge(TRIGGER_NODE_ID, TRIGGER_HANDLE, definition.start));
  }

  for (const key of keys) {
    const step = definition.steps[key] as Step;

    for (const branch of branchesOf(step.type)) {
      const target = getBranchTarget(step, branch);

      if (target && definition.steps[target]) {
        edges.push(makeEdge(key, branch, target));
      }
    }
  }

  return {
    nodes: [triggerNode, ...stepNodes],
    edges,
    settings: { reentry: definition.reentry, maxLifetime: definition.maxLifetime ?? null },
  };
}

function roundPosition(position: Position): Position {
  return { x: Math.round(position.x), y: Math.round(position.y) };
}

/** Converts the canvas back to the definition JSON, including `layout` positions. */
export function graphToDefinition(graph: SequenceGraph): SequenceDefinition {
  const triggerNode = graph.nodes.find((node): node is TriggerNode => node.data.kind === "trigger");
  const stepNodes = graph.nodes.filter(isStepNode);
  const stepKeys = new Set(stepNodes.map((node) => node.id));
  const steps: Record<string, Step> = {};
  const layout: Record<string, Position> = {};

  for (const node of stepNodes) {
    const branches: Partial<Record<BranchName, string>> = {};

    for (const branch of branchesOf(node.data.step.type)) {
      const edge = graph.edges.find(
        (candidate) => candidate.source === node.id && candidate.sourceHandle === branch,
      );

      if (edge && stepKeys.has(edge.target)) {
        branches[branch] = edge.target;
      }
    }

    steps[node.id] = { ...node.data.step, ...branches };
    layout[node.id] = roundPosition(node.position);
  }

  if (triggerNode) {
    layout[TRIGGER_NODE_ID] = roundPosition(triggerNode.position);
  }

  const startEdge = graph.edges.find((edge) => edge.source === TRIGGER_NODE_ID);
  const start = startEdge && stepKeys.has(startEdge.target) ? startEdge.target : null;

  return {
    trigger: triggerNode?.data.trigger ?? { type: "MANUAL" },
    start,
    reentry: graph.settings.reentry,
    ...(graph.settings.maxLifetime ? { maxLifetime: graph.settings.maxLifetime } : {}),
    steps,
    layout,
  };
}

/**
 * Connects `source.handle` to `target`, replacing any previous edge from the same handle (each
 * branch has exactly one target). Self-connections and connections into the trigger are ignored.
 */
export function connect(
  edges: readonly SequenceEdge[],
  source: string,
  handle: string,
  target: string,
): SequenceEdge[] {
  if (source === target || target === TRIGGER_NODE_ID) {
    return [...edges];
  }

  return [
    ...edges.filter((edge) => !(edge.source === source && edge.sourceHandle === handle)),
    makeEdge(source, handle, target),
  ];
}

/** Renames a step key everywhere: node id, data and edges. */
export function renameStep(
  graph: Pick<SequenceGraph, "nodes" | "edges">,
  from: string,
  to: string,
): Pick<SequenceGraph, "nodes" | "edges"> {
  return {
    nodes: graph.nodes.map((node) =>
      node.id === from && isStepNode(node)
        ? { ...node, id: to, data: { ...node.data, key: to } }
        : node,
    ),
    edges: graph.edges.map((edge) => {
      const source = edge.source === from ? to : edge.source;
      const target = edge.target === from ? to : edge.target;

      return source === edge.source && target === edge.target
        ? edge
        : { ...edge, id: edgeId(source, edge.sourceHandle ?? ""), source, target };
    }),
  };
}
