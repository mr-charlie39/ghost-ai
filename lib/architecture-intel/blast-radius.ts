import type { CanvasEdge, CanvasNode } from "@/types/canvas";

export interface BlastRadiusResult {
  originNodeId: string;
  directDownstream: string[];
  transitiveDownstream: string[];
  upstreamCallers: string[];
  affectedNodeIds: string[];
  affectedEdgeIds: string[];
}

export function computeBlastRadius(
  originNodeId: string,
  nodes: readonly CanvasNode[],
  edges: readonly CanvasEdge[]
): BlastRadiusResult {
  const nodeIds = new Set(nodes.map((n) => n.id));
  if (!nodeIds.has(originNodeId)) {
    return {
      originNodeId,
      directDownstream: [],
      transitiveDownstream: [],
      upstreamCallers: [],
      affectedNodeIds: [],
      affectedEdgeIds: [],
    };
  }

  const outgoing = new Map<string, CanvasEdge[]>();
  const incoming = new Map<string, CanvasEdge[]>();
  for (const edge of edges) {
    if (!outgoing.has(edge.source)) outgoing.set(edge.source, []);
    outgoing.get(edge.source)!.push(edge);
    if (!incoming.has(edge.target)) incoming.set(edge.target, []);
    incoming.get(edge.target)!.push(edge);
  }

  const directDownstream = Array.from(
    new Set((outgoing.get(originNodeId) ?? []).map((e) => e.target))
  ).filter((id) => id !== originNodeId);

  const visitedDown = new Set<string>([originNodeId]);
  const queue = [...directDownstream];
  const affectedEdges = new Set<string>(
    (outgoing.get(originNodeId) ?? []).map((e) => e.id)
  );

  while (queue.length > 0) {
    const curr = queue.shift()!;
    if (visitedDown.has(curr)) continue;
    visitedDown.add(curr);
    for (const edge of outgoing.get(curr) ?? []) {
      affectedEdges.add(edge.id);
      if (!visitedDown.has(edge.target)) {
        queue.push(edge.target);
      }
    }
  }

  visitedDown.delete(originNodeId);
  const directSet = new Set(directDownstream);
  const transitiveDownstream = Array.from(visitedDown).filter(
    (id) => !directSet.has(id)
  );

  // Upstream callers depend on the origin node (if origin fails, callers degrade)
  const visitedUp = new Set<string>([originNodeId]);
  const upQueue = (incoming.get(originNodeId) ?? []).map((e) => {
    affectedEdges.add(e.id);
    return e.source;
  });
  while (upQueue.length > 0) {
    const curr = upQueue.shift()!;
    if (visitedUp.has(curr)) continue;
    visitedUp.add(curr);
    for (const edge of incoming.get(curr) ?? []) {
      affectedEdges.add(edge.id);
      if (!visitedUp.has(edge.source)) {
        upQueue.push(edge.source);
      }
    }
  }
  visitedUp.delete(originNodeId);

  const affectedNodeIds = Array.from(
    new Set([originNodeId, ...visitedDown, ...visitedUp])
  );

  return {
    originNodeId,
    directDownstream,
    transitiveDownstream,
    upstreamCallers: Array.from(visitedUp),
    affectedNodeIds,
    affectedEdgeIds: Array.from(affectedEdges),
  };
}
