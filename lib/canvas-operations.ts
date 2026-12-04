import { SHAPE_DEFAULT_SIZES, type CanvasEdge, type CanvasNode } from "@/types/canvas";

export type AlignMode = "left" | "center" | "right" | "top" | "middle" | "bottom";
export type DistributeAxis = "horizontal" | "vertical";

export interface AlignmentGuideResult {
  xLines: number[];
  yLines: number[];
  snappedX?: number;
  snappedY?: number;
}

export function getNodeBox(node: CanvasNode): {
  x: number;
  y: number;
  width: number;
  height: number;
  cx: number;
  cy: number;
  right: number;
  bottom: number;
} {
  const shape = node.data?.shape ?? "rectangle";
  const fallback = SHAPE_DEFAULT_SIZES[shape] ?? SHAPE_DEFAULT_SIZES.rectangle;
  const width = node.width ?? node.measured?.width ?? fallback.width;
  const height = node.height ?? node.measured?.height ?? fallback.height;
  const x = node.position.x;
  const y = node.position.y;
  return {
    x,
    y,
    width,
    height,
    cx: x + width / 2,
    cy: y + height / 2,
    right: x + width,
    bottom: y + height,
  };
}

export function computeAlignmentGuides(
  draggedNode: CanvasNode,
  allNodes: readonly CanvasNode[],
  threshold = 6
): AlignmentGuideResult {
  const box = getNodeBox(draggedNode);
  const xLines = new Set<number>();
  const yLines = new Set<number>();
  let snappedX: number | undefined;
  let snappedY: number | undefined;
  let bestDx = threshold + 1;
  let bestDy = threshold + 1;

  for (const other of allNodes) {
    if (other.id === draggedNode.id) continue;
    const o = getNodeBox(other);

    const xCandidates: Array<{ my: number; target: number; offset: number }> = [
      { my: box.x, target: o.x, offset: 0 },
      { my: box.cx, target: o.cx, offset: -box.width / 2 },
      { my: box.right, target: o.right, offset: -box.width },
    ];
    for (const c of xCandidates) {
      const dist = Math.abs(c.my - c.target);
      if (dist <= threshold) {
        xLines.add(c.target);
        if (dist < bestDx) {
          bestDx = dist;
          snappedX = Math.round(c.target + c.offset);
        }
      }
    }

    const yCandidates: Array<{ my: number; target: number; offset: number }> = [
      { my: box.y, target: o.y, offset: 0 },
      { my: box.cy, target: o.cy, offset: -box.height / 2 },
      { my: box.bottom, target: o.bottom, offset: -box.height },
    ];
    for (const c of yCandidates) {
      const dist = Math.abs(c.my - c.target);
      if (dist <= threshold) {
        yLines.add(c.target);
        if (dist < bestDy) {
          bestDy = dist;
          snappedY = Math.round(c.target + c.offset);
        }
      }
    }
  }

  return {
    xLines: Array.from(xLines),
    yLines: Array.from(yLines),
    snappedX,
    snappedY,
  };
}

export function alignNodes(
  nodes: readonly CanvasNode[],
  mode: AlignMode
): Array<{ id: string; position: { x: number; y: number } }> {
  if (nodes.length < 2) return [];
  const boxes = nodes.map((n) => ({ node: n, box: getNodeBox(n) }));

  const minX = Math.min(...boxes.map((b) => b.box.x));
  const maxRight = Math.max(...boxes.map((b) => b.box.right));
  const avgCx = (minX + maxRight) / 2;

  const minY = Math.min(...boxes.map((b) => b.box.y));
  const maxBottom = Math.max(...boxes.map((b) => b.box.bottom));
  const avgCy = (minY + maxBottom) / 2;

  return boxes.map(({ node, box }) => {
    let x = box.x;
    let y = box.y;
    switch (mode) {
      case "left":
        x = minX;
        break;
      case "center":
        x = Math.round(avgCx - box.width / 2);
        break;
      case "right":
        x = maxRight - box.width;
        break;
      case "top":
        y = minY;
        break;
      case "middle":
        y = Math.round(avgCy - box.height / 2);
        break;
      case "bottom":
        y = maxBottom - box.height;
        break;
    }
    return { id: node.id, position: { x, y } };
  });
}

export function distributeNodes(
  nodes: readonly CanvasNode[],
  axis: DistributeAxis
): Array<{ id: string; position: { x: number; y: number } }> {
  if (nodes.length < 3) return [];
  const boxes = nodes.map((n) => ({ node: n, box: getNodeBox(n) }));

  if (axis === "horizontal") {
    boxes.sort((a, b) => a.box.x - b.box.x);
    const first = boxes[0].box;
    const last = boxes[boxes.length - 1].box;
    const totalWidths = boxes.reduce((sum, b) => sum + b.box.width, 0);
    const span = last.right - first.x;
    const gap = (span - totalWidths) / (boxes.length - 1);
    let cursor = first.x;
    return boxes.map(({ node, box }) => {
      const pos = { x: Math.round(cursor), y: box.y };
      cursor += box.width + gap;
      return { id: node.id, position: pos };
    });
  }

  boxes.sort((a, b) => a.box.y - b.box.y);
  const first = boxes[0].box;
  const last = boxes[boxes.length - 1].box;
  const totalHeights = boxes.reduce((sum, b) => sum + b.box.height, 0);
  const span = last.bottom - first.y;
  const gap = (span - totalHeights) / (boxes.length - 1);
  let cursor = first.y;
  return boxes.map(({ node, box }) => {
    const pos = { x: box.x, y: Math.round(cursor) };
    cursor += box.height + gap;
    return { id: node.id, position: pos };
  });
}

export function duplicateNodesAndEdges(
  selectedNodes: readonly CanvasNode[],
  allEdges: readonly CanvasEdge[],
  includeConnections = true,
  offset: { x: number; y: number } = { x: 40, y: 40 }
): { newNodes: CanvasNode[]; newEdges: CanvasEdge[] } {
  if (selectedNodes.length === 0) {
    return { newNodes: [], newEdges: [] };
  }

  const stamp = Date.now();
  const idMap = new Map<string, string>();

  const newNodes: CanvasNode[] = selectedNodes.map((node, idx) => {
    const newId = `${node.data?.shape ?? "node"}-copy-${stamp}-${idx}`;
    idMap.set(node.id, newId);
    return {
      ...node,
      id: newId,
      selected: true,
      parentId: node.parentId && idMap.has(node.parentId) ? idMap.get(node.parentId) : undefined,
      position: {
        x: Math.round(node.position.x + offset.x),
        y: Math.round(node.position.y + offset.y),
      },
      data: {
        ...node.data,
      },
    };
  });

  const newEdges: CanvasEdge[] = [];
  if (includeConnections) {
    allEdges.forEach((edge, idx) => {
      const newSource = idMap.get(edge.source);
      const newTarget = idMap.get(edge.target);
      if (newSource && newTarget) {
        newEdges.push({
          ...edge,
          id: `edge-copy-${stamp}-${idx}`,
          source: newSource,
          target: newTarget,
          selected: false,
          data: edge.data ? { ...edge.data } : undefined,
        });
      }
    });
  }

  return { newNodes, newEdges };
}

export function computeZOrderUpdates(
  nodes: readonly CanvasNode[],
  selectedIds: ReadonlySet<string>,
  direction: "forward" | "backward"
): Array<{ id: string; zIndex: number }> {
  const maxZ = nodes.reduce((m, n) => Math.max(m, n.zIndex ?? 0), 0);
  const minZ = nodes.reduce((m, n) => Math.min(m, n.zIndex ?? 0), Infinity);
  const safeMinZ = Number.isFinite(minZ) ? minZ : 0;

  return nodes
    .filter((n) => selectedIds.has(n.id))
    .map((n) => ({
      id: n.id,
      zIndex: direction === "forward" ? maxZ + 1 : Math.max(-10, safeMinZ - 1),
    }));
}
