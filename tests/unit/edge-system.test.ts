import { describe, expect, it } from "vitest";
import { Position } from "@xyflow/react";
import {
  computeEdgePath,
  getEdgeStrokeDasharray,
  resolveMarkerConfig,
  suggestEdgeProperties,
} from "@/lib/edge-utils";

describe("Advanced Edge System", () => {
  it("maps line styles to SVG dasharray values", () => {
    expect(getEdgeStrokeDasharray("solid")).toBeUndefined();
    expect(getEdgeStrokeDasharray("dashed")).toBe("6 4");
    expect(getEdgeStrokeDasharray("dotted")).toBe("2 4");
  });

  it("computes paths for smoothstep, orthogonal, curved, and straight routings", () => {
    const base = {
      sourceX: 0,
      sourceY: 0,
      targetX: 200,
      targetY: 120,
      sourcePosition: Position.Right,
      targetPosition: Position.Left,
    };

    for (const routing of ["smoothstep", "orthogonal", "curved", "straight"] as const) {
      const [path, lx, ly] = computeEdgePath({ ...base, routing });
      expect(path.startsWith("M")).toBe(true);
      expect(Number.isFinite(lx)).toBe(true);
      expect(Number.isFinite(ly)).toBe(true);
    }
  });

  it("resolves directional marker flags", () => {
    expect(resolveMarkerConfig("forward")).toEqual({ hasStart: false, hasEnd: true });
    expect(resolveMarkerConfig("backward")).toEqual({ hasStart: true, hasEnd: false });
    expect(resolveMarkerConfig("bidirectional")).toEqual({ hasStart: true, hasEnd: true });
    expect(resolveMarkerConfig("none")).toEqual({ hasStart: false, hasEnd: false });
  });

  it("suggests protocols and relationship types by component category", () => {
    expect(suggestEdgeProperties("api-gateway", "kafka").relationshipType).toBe("asynchronous");
    expect(suggestEdgeProperties("service", "postgresql").protocols).toContain("JDBC");
  });
});
