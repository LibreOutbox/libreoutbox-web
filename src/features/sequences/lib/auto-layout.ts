import dagre from "@dagrejs/dagre";

import type { SequenceEdge, SequenceNode } from "./graph";

export const NODE_WIDTH = 260;
export const NODE_HEIGHT = 96;

/** Top-to-bottom layered layout (dagre). Returns new nodes with updated positions. */
export function autoLayout(
  nodes: readonly SequenceNode[],
  edges: readonly SequenceEdge[],
): SequenceNode[] {
  const graph = new dagre.graphlib.Graph();
  graph.setGraph({ rankdir: "TB", nodesep: 48, ranksep: 72, marginx: 16, marginy: 16 });
  graph.setDefaultEdgeLabel(() => ({}));

  for (const node of nodes) {
    graph.setNode(node.id, {
      width: node.measured?.width ?? NODE_WIDTH,
      height: node.measured?.height ?? NODE_HEIGHT,
    });
  }

  for (const edge of edges) {
    if (graph.hasNode(edge.source) && graph.hasNode(edge.target)) {
      graph.setEdge(edge.source, edge.target);
    }
  }

  dagre.layout(graph);

  return nodes.map((node) => {
    const laidOut = graph.node(node.id) as
      { x: number; y: number; width: number; height: number } | undefined;

    if (!laidOut) {
      return node;
    }

    return {
      ...node,
      position: {
        x: Math.round(laidOut.x - laidOut.width / 2),
        y: Math.round(laidOut.y - laidOut.height / 2),
      },
    };
  });
}
