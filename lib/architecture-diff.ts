import type { CanvasEdge, CanvasNode } from "@/types/canvas";

export type DiffStatus = "added" | "removed" | "modified" | "unchanged";

export interface NodeDiffEntry {
  id: string;
  status: DiffStatus;
  label: string;
  changes: string[];
}

export interface EdgeDiffEntry {
  id: string;
  status: DiffStatus;
  source: string;
  target: string;
}

export interface ArchitectureDiffResult {
  nodes: NodeDiffEntry[];
  edges: EdgeDiffEntry[];
  summary: {
    addedNodes: number;
    removedNodes: number;
    modifiedNodes: number;
    addedEdges: number;
    removedEdges: number;
  };
}

export function compareCanvasVersions(
  baseNodes: readonly CanvasNode[],
  baseEdges: readonly CanvasEdge[],
  targetNodes: readonly CanvasNode[],
  targetEdges: readonly CanvasEdge[]
): ArchitectureDiffResult {
  const baseNodeMap = new Map(baseNodes.map((n) => [n.id, n]));
  const targetNodeMap = new Map(targetNodes.map((n) => [n.id, n]));

  const nodeDiffs: NodeDiffEntry[] = [];
  let addedNodes = 0;
  let removedNodes = 0;
  let modifiedNodes = 0;

  for (const target of targetNodes) {
    const base = baseNodeMap.get(target.id);
    if (!base) {
      addedNodes += 1;
      nodeDiffs.push({
        id: target.id,
        status: "added",
        label: target.data?.label || target.id,
        changes: ["Added component"],
      });
      continue;
    }

    const changes: string[] = [];
    if ((base.data?.label ?? "") !== (target.data?.label ?? "")) {
      changes.push("Label changed");
    }
    if ((base.data?.shape ?? "rectangle") !== (target.data?.shape ?? "rectangle")) {
      changes.push("Shape changed");
    }
    if ((base.data?.color ?? "") !== (target.data?.color ?? "")) {
      changes.push("Color changed");
    }
    if ((base.data?.componentId ?? "") !== (target.data?.componentId ?? "")) {
      changes.push("Component type changed");
    }
    if (base.parentId !== target.parentId) {
      changes.push("Container membership changed");
    }

    if (changes.length > 0) {
      modifiedNodes += 1;
      nodeDiffs.push({
        id: target.id,
        status: "modified",
        label: target.data?.label || target.id,
        changes,
      });
    } else {
      nodeDiffs.push({
        id: target.id,
        status: "unchanged",
        label: target.data?.label || target.id,
        changes: [],
      });
    }
  }

  for (const base of baseNodes) {
    if (!targetNodeMap.has(base.id)) {
      removedNodes += 1;
      nodeDiffs.push({
        id: base.id,
        status: "removed",
        label: base.data?.label || base.id,
        changes: ["Removed component"],
      });
    }
  }

  const baseEdgeMap = new Map(baseEdges.map((e) => [e.id, e]));
  const targetEdgeMap = new Map(targetEdges.map((e) => [e.id, e]));
  const edgeDiffs: EdgeDiffEntry[] = [];
  let addedEdges = 0;
  let removedEdges = 0;

  for (const target of targetEdges) {
    if (!baseEdgeMap.has(target.id)) {
      addedEdges += 1;
      edgeDiffs.push({
        id: target.id,
        status: "added",
        source: target.source,
        target: target.target,
      });
    }
  }

  for (const base of baseEdges) {
    if (!targetEdgeMap.has(base.id)) {
      removedEdges += 1;
      edgeDiffs.push({
        id: base.id,
        status: "removed",
        source: base.source,
        target: base.target,
      });
    }
  }

  return {
    nodes: nodeDiffs,
    edges: edgeDiffs,
    summary: {
      addedNodes,
      removedNodes,
      modifiedNodes,
      addedEdges,
      removedEdges,
    },
  };
}
