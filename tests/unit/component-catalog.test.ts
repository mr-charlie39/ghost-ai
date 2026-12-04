import { describe, expect, it } from "vitest";
import {
  COMPONENT_CATALOG,
  COMPONENT_CATEGORIES,
  getCatalogComponent,
  searchComponentCatalog,
} from "@/lib/component-catalog";
import { validateNodeConnection } from "@/lib/connection-validator";
import type { CanvasNode } from "@/types/canvas";

describe("Technology Component Catalog & Connection Validation", () => {
  it("provides 15 categories and 50+ unique components", () => {
    expect(COMPONENT_CATEGORIES).toHaveLength(15);
    expect(COMPONENT_CATALOG.length).toBeGreaterThanOrEqual(50);

    const ids = new Set(COMPONENT_CATALOG.map((c) => c.id));
    expect(ids.size).toBe(COMPONENT_CATALOG.length);
  });

  it("searches catalog by keyword and category", () => {
    expect(getCatalogComponent("postgresql")?.defaultShape).toBe("cylinder");
    expect(searchComponentCatalog("kafka", "Messaging")).toHaveLength(1);
    expect(searchComponentCatalog("", "Databases").length).toBeGreaterThanOrEqual(10);
  });

  it("warns on direct frontend-to-database or self connections", () => {
    const reactNode: CanvasNode = {
      id: "web",
      type: "canvasNode",
      position: { x: 0, y: 0 },
      data: { label: "React App", componentId: "react", shape: "rectangle" },
    };
    const dbNode: CanvasNode = {
      id: "db",
      type: "canvasNode",
      position: { x: 200, y: 0 },
      data: { label: "PostgreSQL", componentId: "postgresql", shape: "cylinder" },
    };

    const directRes = validateNodeConnection(reactNode, dbNode);
    expect(directRes.valid).toBe(true);
    expect(directRes.warnings.length).toBeGreaterThan(0);

    const selfRes = validateNodeConnection(reactNode, reactNode);
    expect(selfRes.valid).toBe(false);
  });
});
