import dagre from "dagre";
import { SHAPE_DEFAULT_SIZES, type CanvasEdge, type CanvasNode } from "@/types/canvas";

export type LayoutDirection = "LR" | "TB";

export interface AutoLayoutOptions {
  direction?: LayoutDirection;
  nodeSep?: number;
  rankSep?: number;
  marginX?: number;
  marginY?: number;
}

function getNodeDimensions(node: CanvasNode): { width: number; height: number } {
  const shape = node.data?.shape ?? "rectangle";
  const fallback = SHAPE_DEFAULT_SIZES[shape] ?? SHAPE_DEFAULT_SIZES.rectangle;
  const width =
    typeof node.width === "number" && node.width > 0
      ? node.width
      : typeof node.measured?.width === "number" && node.measured.width > 0
      ? node.measured.width
      : fallback.width;
  const height =
    typeof node.height === "number" && node.height > 0
      ? node.height
      : typeof node.measured?.height === "number" && node.measured.height > 0
      ? node.measured.height
      : fallback.height;
  return { width, height };
}

/**
 * Computes a deterministic hierarchical layout using Dagre.
 * Preserves all node IDs, labels, shapes, colors, and metadata.
 */
export function computeAutoLayout(
  nodes: readonly CanvasNode[],
  edges: readonly CanvasEdge[],
  options: AutoLayoutOptions = {}
): CanvasNode[] {
  if (nodes.length === 0) return [];

  const direction = options.direction ?? "LR";
  const graph = new dagre.graphlib.Graph();
  graph.setDefaultEdgeLabel(() => ({}));
  graph.setGraph({
    rankdir: direction,
    nodesep: options.nodeSep ?? 64,
    ranksep: options.rankSep ?? 96,
    marginx: options.marginX ?? 40,
    marginy: options.marginY ?? 40,
  });

  // Sort nodes and edges deterministically so identical graphs always produce identical coordinates
  const sortedNodes = [...nodes].sort((a, b) => a.id.localeCompare(b.id));
  const nodeIds = new Set(sortedNodes.map((n) => n.id));

  for (const node of sortedNodes) {
    const { width, height } = getNodeDimensions(node);
    graph.setNode(node.id, { width, height });
  }

  const sortedEdges = [...edges]
    .filter((e) => nodeIds.has(e.source) && nodeIds.has(e.target))
    .sort((a, b) => a.id.localeCompare(b.id));

  for (const edge of sortedEdges) {
    graph.setEdge(edge.source, edge.target);
  }

  dagre.layout(graph);

  return nodes.map((node) => {
    const positioned = graph.node(node.id);
    if (!positioned) return node;
    const { width, height } = getNodeDimensions(node);
    return {
      ...node,
      position: {
        x: Math.round(positioned.x - width / 2),
        y: Math.round(positioned.y - height / 2),
      },
    };
  });
}
