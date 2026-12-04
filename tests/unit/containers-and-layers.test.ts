import { describe, expect, it } from "vitest";
import {
  createContainerNode,
  groupNodesIntoContainer,
  toggleContainerCollapseState,
  ungroupContainerNodes,
} from "@/lib/container-presets";
import type { CanvasNode } from "@/types/canvas";

function makeNode(id: string, x: number, y: number): CanvasNode {
  return {
    id,
    type: "canvasNode",
    position: { x, y },
    width: 120,
    height: 60,
    data: { label: id, shape: "rectangle" },
  };
}

describe("Architecture Containers & Grouping", () => {
  it("groups selected nodes into a parent container with relative coordinates", () => {
    const a = makeNode("a", 100, 100);
    const b = makeNode("b", 300, 200);
    const grouped = groupNodesIntoContainer([a, b], "vpc");
    expect(grouped).not.toBeNull();
    expect(grouped!.container.type).toBe("containerNode");
    expect(grouped!.container.data.containerType).toBe("vpc");
    expect(grouped!.updatedChildren).toHaveLength(2);
    expect(grouped!.updatedChildren[0].parentId).toBe(grouped!.container.id);
    expect(grouped!.updatedChildren[0].position.x).toBe(100 - grouped!.container.position.x);
  });

  it("ungroups container children back to absolute canvas coordinates", () => {
    const container = createContainerNode("kubernetes-cluster", { x: 200, y: 150 });
    const child: CanvasNode = {
      ...makeNode("pod-1", 40, 60),
      parentId: container.id,
      extent: "parent",
    };

    const { releasedChildren } = ungroupContainerNodes(container.id, [container, child]);
    expect(releasedChildren).toHaveLength(1);
    expect(releasedChildren[0].parentId).toBeUndefined();
    expect(releasedChildren[0].position).toEqual({ x: 240, y: 210 });
  });

  it("collapses and expands container children cleanly", () => {
    const container = createContainerNode("system-boundary", { x: 0, y: 0 });
    const child: CanvasNode = {
      ...makeNode("svc-1", 20, 60),
      parentId: container.id,
    };

    const collapsed = toggleContainerCollapseState(container, [container, child]);
    expect(collapsed.nextCollapsed).toBe(true);
    expect(collapsed.updatedChildren[0].hidden).toBe(true);

    const expanded = toggleContainerCollapseState(
      collapsed.updatedContainer,
      [collapsed.updatedContainer, ...collapsed.updatedChildren]
    );
    expect(expanded.nextCollapsed).toBe(false);
    expect(expanded.updatedChildren[0].hidden).toBe(false);
  });
});
