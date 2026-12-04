import { describe, expect, it } from "vitest";
import {
  alignNodes,
  computeAlignmentGuides,
  computeZOrderUpdates,
  distributeNodes,
  duplicateNodesAndEdges,
} from "@/lib/canvas-operations";
import type { CanvasEdge, CanvasNode } from "@/types/canvas";

function makeNode(id: string, x: number, y: number, w = 100, h = 60): CanvasNode {
  return {
    id,
    type: "canvasNode",
    position: { x, y },
    width: w,
    height: h,
    data: { label: id, shape: "rectangle" },
  };
}

describe("Canvas Operations (Alignment, Distribution, Duplication, Z-Order)", () => {
  it("detects smart alignment guides when dragging near neighbor edges or centers", () => {
    const a = makeNode("a", 100, 100, 100, 60);
    const b = makeNode("b", 103, 250, 100, 60);
    const guides = computeAlignmentGuides(b, [a, b], 6);
    expect(guides.xLines).toContain(100);
    expect(guides.snappedX).toBe(100);
  });

  it("aligns and distributes nodes deterministically", () => {
    const n1 = makeNode("n1", 0, 10, 100, 50);
    const n2 = makeNode("n2", 200, 40, 100, 50);
    const n3 = makeNode("n3", 500, 70, 100, 50);

    const alignedLeft = alignNodes([n1, n2, n3], "left");
    expect(alignedLeft.every((u) => u.position.x === 0)).toBe(true);

    const distributed = distributeNodes([n1, n2, n3], "horizontal");
    expect(distributed.map((d) => d.position.x)).toEqual([0, 250, 500]);
  });

  it("duplicates selected nodes along with internal edges", () => {
    const n1 = makeNode("n1", 10, 20);
    const n2 = makeNode("n2", 210, 20);
    const edges: CanvasEdge[] = [
      { id: "e1", source: "n1", target: "n2", type: "canvasEdge", data: { label: "gRPC" } },
      { id: "e2", source: "n2", target: "outside", type: "canvasEdge", data: {} },
    ];

    const { newNodes, newEdges } = duplicateNodesAndEdges([n1, n2], edges, true);
    expect(newNodes).toHaveLength(2);
    expect(newNodes[0].id).not.toBe("n1");
    expect(newNodes[0].position).toEqual({ x: 50, y: 60 });
    expect(newEdges).toHaveLength(1);
    expect(newEdges[0].source).toBe(newNodes[0].id);
    expect(newEdges[0].target).toBe(newNodes[1].id);
  });

  it("computes bring-forward and send-backward zIndex updates", () => {
    const nodes = [
      { ...makeNode("a", 0, 0), zIndex: 2 },
      { ...makeNode("b", 50, 50), zIndex: 5 },
    ];
    expect(computeZOrderUpdates(nodes, new Set(["a"]), "forward")).toEqual([
      { id: "a", zIndex: 6 },
    ]);
    expect(computeZOrderUpdates(nodes, new Set(["b"]), "backward")).toEqual([
      { id: "b", zIndex: 1 },
    ]);
  });
});
