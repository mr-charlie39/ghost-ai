import { describe, expect, it } from "vitest";
import { validateAiProposalAgainstGraph } from "@/lib/ai-mutation-guard";
import { compareCanvasVersions } from "@/lib/architecture-diff";
import {
  exportToJsonModel,
  exportToMarkdownReport,
  exportToPlantUml,
} from "@/lib/canvas-export";
import {
  importFromDockerCompose,
  importFromJsonArchitecture,
  importFromMermaid,
} from "@/lib/canvas-import";
import type { CanvasEdge, CanvasNode } from "@/types/canvas";

const BASE_NODES: CanvasNode[] = [
  {
    id: "api",
    type: "canvasNode",
    position: { x: 0, y: 0 },
    data: { label: "API", shape: "rectangle" },
  },
];

const BASE_EDGES: CanvasEdge[] = [];

describe("Stage 11-13: AI Guard, Importers, Extended Exporters & Diff", () => {
  it("validates AI proposals and rejects unknown node IDs", () => {
    const validRes = validateAiProposalAgainstGraph(
      {
        summary: "Add DB and connect",
        actions: [
          { type: "add_node", id: "db", label: "Postgres", shape: "cylinder", x: 100, y: 0 },
          { type: "add_edge", source: "api", target: "db", label: "SQL" },
        ],
      },
      BASE_NODES,
      BASE_EDGES
    );
    expect(validRes.valid).toBe(true);
    expect(validRes.summary.nodesAdded).toBe(1);
    expect(validRes.summary.edgesAdded).toBe(1);

    const invalidRes = validateAiProposalAgainstGraph(
      {
        summary: "Bad delete",
        actions: [{ type: "delete_node", id: "missing-node" }],
      },
      BASE_NODES,
      BASE_EDGES
    );
    expect(invalidRes.valid).toBe(false);
    expect(invalidRes.errors.length).toBeGreaterThan(0);
  });

  it("imports Mermaid, Docker Compose, and JSON architectures", () => {
    const mmd = importFromMermaid(`flowchart LR\n  A["Gateway"] -->|"HTTPS"| B[("Postgres")]`);
    expect(mmd.nodes).toHaveLength(2);
    expect(mmd.edges).toHaveLength(1);

    const compose = importFromDockerCompose(
      `services:\n  api:\n    image: node:20\n    depends_on:\n      - db\n  db:\n    image: postgres:16\n`
    );
    expect(compose.nodes).toHaveLength(2);
    expect(compose.edges).toHaveLength(1);

    const jsonDoc = exportToJsonModel(mmd.nodes, mmd.edges);
    const reimported = importFromJsonArchitecture(jsonDoc.content);
    expect(reimported.nodes).toHaveLength(2);
  });

  it("exports PlantUML and Markdown Architecture Report", () => {
    const puml = exportToPlantUml(BASE_NODES, BASE_EDGES);
    expect(puml.content).toContain("@startuml");
    expect(puml.content).toContain("@enduml");

    const md = exportToMarkdownReport(BASE_NODES, BASE_EDGES, "Test Architecture");
    expect(md.content).toContain("# Test Architecture");
    expect(md.content).toContain("Deterministic Lint Findings");
  });

  it("computes visual architecture diff between versions", () => {
    const targetNodes: CanvasNode[] = [
      { ...BASE_NODES[0], data: { label: "API v2", shape: "hexagon" } },
      { id: "cache", type: "canvasNode", position: { x: 200, y: 0 }, data: { label: "Redis", shape: "cylinder" } },
    ];
    const diff = compareCanvasVersions(BASE_NODES, BASE_EDGES, targetNodes, []);
    expect(diff.summary.addedNodes).toBe(1);
    expect(diff.summary.modifiedNodes).toBe(1);
    expect(diff.summary.removedNodes).toBe(0);
  });
});
