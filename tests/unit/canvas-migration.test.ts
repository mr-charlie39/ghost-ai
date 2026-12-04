import { describe, expect, it } from "vitest";
import {
  migrateCanvasDocument,
  parseAndMigrateCanvasDocument,
} from "@/lib/canvas-migration";
import {
  CANVAS_SCHEMA_VERSION,
  DEFAULT_NODE_COLOR,
  DEFAULT_NODE_TEXT_COLOR,
  SHAPE_DEFAULT_SIZES,
} from "@/types/canvas";

describe("Canvas Schema Migration (v1 -> v2)", () => {
  it("hydrates legacy v1 { nodes, edges } snapshot to schemaVersion 2 with deterministic defaults", () => {
    const legacySnapshot = {
      nodes: [
        {
          id: "api-1",
          type: "canvasNode",
          position: { x: 100, y: 200 },
          data: {
            label: "API Gateway",
            shape: "diamond",
            customFlag: "keep-me",
          },
        },
        {
          id: "db-1",
          position: { x: 400, y: 200 },
          data: {
            label: "PostgreSQL",
            shape: "cylinder",
            color: "#10233D",
          },
        },
      ],
      edges: [
        {
          id: "edge-1",
          source: "api-1",
          target: "db-1",
          data: { label: "SQL", customEdgeMeta: 42 },
        },
      ],
    };

    const migrated = parseAndMigrateCanvasDocument(legacySnapshot);
    expect(migrated).not.toBeNull();
    expect(migrated!.schemaVersion).toBe(CANVAS_SCHEMA_VERSION);
    expect(migrated!.nodes).toHaveLength(2);
    expect(migrated!.edges).toHaveLength(1);

    const apiNode = migrated!.nodes[0];
    expect(apiNode.id).toBe("api-1");
    expect(apiNode.width).toBe(SHAPE_DEFAULT_SIZES.diamond.width);
    expect(apiNode.height).toBe(SHAPE_DEFAULT_SIZES.diamond.height);
    expect(apiNode.data.color).toBe(DEFAULT_NODE_COLOR);
    expect(apiNode.data.textColor).toBe(DEFAULT_NODE_TEXT_COLOR);
    expect(apiNode.data.customFlag).toBe("keep-me");

    const dbNode = migrated!.nodes[1];
    expect(dbNode.type).toBe("canvasNode");
    expect(dbNode.data.color).toBe("#10233D");

    const edge = migrated!.edges[0];
    expect(edge.id).toBe("edge-1");
    expect(edge.data?.label).toBe("SQL");
    expect(edge.data?.lineStyle).toBe("solid");
    expect(edge.data?.relationshipType).toBe("synchronous");
    expect(edge.data?.direction).toBe("forward");
    expect(edge.data?.routing).toBe("smoothstep");
    expect(edge.data?.strokeWidth).toBe(1.5);
    expect(edge.data?.animated).toBe(false);
    expect(edge.data?.customEdgeMeta).toBe(42);
  });

  it("preserves v2 fields such as layers, views, containerType, and edge protocols", () => {
    const v2Doc = {
      schemaVersion: 2,
      nodes: [
        {
          id: "vpc-1",
          type: "containerNode",
          position: { x: 0, y: 0 },
          width: 400,
          height: 300,
          data: {
            label: "Prod VPC",
            shape: "group-container",
            containerType: "vpc",
            locked: true,
          },
        },
      ],
      edges: [
        {
          id: "e-1",
          source: "a",
          target: "b",
          data: {
            lineStyle: "dashed",
            relationshipType: "asynchronous",
            direction: "bidirectional",
            routing: "orthogonal",
            protocol: "Kafka",
            animated: true,
          },
        },
      ],
      layers: [{ id: "infra", name: "Infrastructure", visible: true, locked: false, order: 1 }],
      activeViewId: "default",
    };

    const migrated = parseAndMigrateCanvasDocument(v2Doc);
    expect(migrated).not.toBeNull();
    expect(migrated!.nodes[0].type).toBe("containerNode");
    expect(migrated!.nodes[0].draggable).toBe(false);
    expect(migrated!.nodes[0].data.containerType).toBe("vpc");
    expect(migrated!.edges[0].data?.lineStyle).toBe("dashed");
    expect(migrated!.edges[0].data?.relationshipType).toBe("asynchronous");
    expect(migrated!.edges[0].data?.direction).toBe("bidirectional");
    expect(migrated!.edges[0].data?.routing).toBe("orthogonal");
    expect(migrated!.edges[0].data?.protocol).toBe("Kafka");
    expect(migrated!.edges[0].data?.animated).toBe(true);
    expect(migrated!.layers).toHaveLength(1);
    expect(migrated!.activeViewId).toBe("default");
  });

  it("falls back safely on malformed input without throwing", () => {
    expect(parseAndMigrateCanvasDocument(null)).toBeNull();
    expect(parseAndMigrateCanvasDocument({ nodes: "bad" })).toBeNull();

    const fallback = migrateCanvasDocument(undefined);
    expect(fallback.schemaVersion).toBe(2);
    expect(fallback.nodes).toEqual([]);
    expect(fallback.edges).toEqual([]);
  });
});
