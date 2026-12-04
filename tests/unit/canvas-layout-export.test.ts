import { describe, expect, it } from "vitest";
import {
  exportToDockerCompose,
  exportToMermaid,
  exportToTerraform,
} from "@/lib/canvas-export";
import { computeAutoLayout } from "@/lib/canvas-layout";
import type { CanvasEdge, CanvasNode } from "@/types/canvas";

const sampleNodes: CanvasNode[] = [
  {
    id: "n-gateway",
    type: "canvasNode",
    position: { x: 0, y: 0 },
    width: 160,
    height: 72,
    data: { label: "API Gateway", shape: "hexagon", color: "#10233D" },
  },
  {
    id: "n-service",
    type: "canvasNode",
    position: { x: 0, y: 0 },
    width: 160,
    height: 72,
    data: { label: "Auth Service", shape: "pill", color: "#2E1938" },
  },
  {
    id: "n-db",
    type: "canvasNode",
    position: { x: 0, y: 0 },
    width: 140,
    height: 84,
    data: { label: "Postgres DB", shape: "cylinder", color: "#0F2E18" },
  },
  {
    id: "n-orphan",
    type: "canvasNode",
    position: { x: 0, y: 0 },
    width: 140,
    height: 72,
    data: { label: "Redis Cache", shape: "rectangle" },
  },
];

const sampleEdges: CanvasEdge[] = [
  {
    id: "e1",
    source: "n-gateway",
    target: "n-service",
    type: "canvasEdge",
    data: { label: "HTTPS" },
  },
  {
    id: "e2",
    source: "n-service",
    target: "n-db",
    type: "canvasEdge",
    data: { label: "SQL" },
  },
];

describe("Canvas Auto-Layout (Dagre)", () => {
  it("computes non-overlapping deterministic LR and TB layouts while preserving metadata", () => {
    const lr1 = computeAutoLayout(sampleNodes, sampleEdges, { direction: "LR" });
    const lr2 = computeAutoLayout(sampleNodes, sampleEdges, { direction: "LR" });
    expect(lr1).toEqual(lr2);

    const gateway = lr1.find((n) => n.id === "n-gateway")!;
    const service = lr1.find((n) => n.id === "n-service")!;
    const db = lr1.find((n) => n.id === "n-db")!;
    expect(gateway.position.x).toBeLessThan(service.position.x);
    expect(service.position.x).toBeLessThan(db.position.x);
    expect(gateway.data.label).toBe("API Gateway");
    expect(gateway.data.color).toBe("#10233D");

    const tb = computeAutoLayout(sampleNodes, sampleEdges, { direction: "TB" });
    const tbGateway = tb.find((n) => n.id === "n-gateway")!;
    const tbDb = tb.find((n) => n.id === "n-db")!;
    expect(tbGateway.position.y).toBeLessThan(tbDb.position.y);
  });

  it("handles empty node arrays gracefully", () => {
    expect(computeAutoLayout([], [])).toEqual([]);
  });
});

describe("Multi-Format Architecture Export", () => {
  it("exports valid Mermaid flowchart preserving shapes and edge labels", () => {
    const result = exportToMermaid(sampleNodes, sampleEdges, "LR");
    expect(result.filename).toBe("architecture.mmd");
    expect(result.content).toContain("flowchart LR");
    expect(result.content).toContain('n_gateway{{"API Gateway"}}');
    expect(result.content).toContain('n_service(["Auth Service"])');
    expect(result.content).toContain('n_db[("Postgres DB")]');
    expect(result.content).toContain('n_gateway -->|"HTTPS"| n_service');
  });

  it("exports starter Docker Compose with dependencies and placeholder secrets", () => {
    const result = exportToDockerCompose(sampleNodes, sampleEdges);
    expect(result.filename).toBe("docker-compose.yml");
    expect(result.content).toContain("postgres:16-alpine");
    expect(result.content).toContain("redis:7-alpine");
    expect(result.content).toContain("${POSTGRES_PASSWORD:?Set POSTGRES_PASSWORD}");
    expect(result.content).toContain("depends_on:");
    expect(result.warnings.length).toBeGreaterThan(0);
  });

  it("exports starter Terraform HCL with variables and validation warnings", () => {
    const result = exportToTerraform(sampleNodes);
    expect(result.filename).toBe("main.tf");
    expect(result.content).toContain('resource "aws_db_instance"');
    expect(result.content).toContain('resource "aws_elasticache_cluster"');
    expect(result.content).toContain("var.project_name");
    expect(result.warnings.some((w) => w.includes("terraform validate"))).toBe(
      true
    );
  });
});
