import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import React from "react";
import { ShapeVisual } from "@/components/canvas/shape-visual";
import {
  ALL_SHAPE_DEFINITIONS,
  QUICK_DOCK_SHAPES,
  SHAPE_REGISTRY,
  searchShapes,
} from "@/lib/shape-registry";
import { NODE_SHAPES, SHAPE_DEFAULT_SIZES } from "@/types/canvas";

describe("Shape Registry & 20-Shape Visual Renderer", () => {
  it("registers all 20 shapes with valid default and min sizes", () => {
    expect(NODE_SHAPES).toHaveLength(20);
    expect(ALL_SHAPE_DEFINITIONS).toHaveLength(20);
    expect(QUICK_DOCK_SHAPES.length).toBeGreaterThanOrEqual(6);

    for (const shape of NODE_SHAPES) {
      const def = SHAPE_REGISTRY[shape];
      expect(def).toBeDefined();
      expect(def.id).toBe(shape);
      expect(def.defaultSize).toEqual(SHAPE_DEFAULT_SIZES[shape]);
      expect(def.minSize.width).toBeGreaterThan(0);
      expect(def.minSize.height).toBeGreaterThan(0);
    }
  });

  it("filters shapes by query and category", () => {
    expect(searchShapes("kubernetes")).toHaveLength(1);
    expect(searchShapes("kubernetes")[0].id).toBe("kubernetes-pod");
    expect(searchShapes("", "Flowchart").length).toBeGreaterThanOrEqual(4);
    expect(searchShapes("nonexistent-xyz")).toHaveLength(0);
  });

  it("renders every shape in ShapeVisual without throwing", () => {
    for (const shape of NODE_SHAPES) {
      const { width, height } = SHAPE_DEFAULT_SIZES[shape];
      const html = renderToStaticMarkup(
        React.createElement(ShapeVisual, {
          shape,
          width,
          height,
          fillColor: "#1F1F1F",
          strokeColor: "#2A2A30",
        })
      );
      expect(html.length).toBeGreaterThan(0);
    }
  });
});
