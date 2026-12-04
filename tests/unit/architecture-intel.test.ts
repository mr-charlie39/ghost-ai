import { describe, expect, it } from "vitest";
import { computeBlastRadius } from "@/lib/architecture-intel/blast-radius";
import { estimateArchitectureCapacity } from "@/lib/architecture-intel/capacity";
import { runDeterministicLint } from "@/lib/architecture-intel/linter";
import { simulateFailureScenario } from "@/lib/architecture-intel/simulator";
import { analyzeStrideThreats } from "@/lib/architecture-intel/stride";
import type { CanvasEdge, CanvasNode } from "@/types/canvas";

const NODES: CanvasNode[] = [
  {
    id: "web",
    type: "canvasNode",
    position: { x: 0, y: 0 },
    data: { label: "Next.js", componentId: "nextjs", shape: "rectangle" },
  },
  {
    id: "api",
    type: "canvasNode",
    position: { x: 200, y: 0 },
    data: { label: "API Gateway", componentId: "api-gateway", shape: "diamond" },
  },
  {
    id: "db",
    type: "canvasNode",
    position: { x: 400, y: 0 },
    data: { label: "PostgreSQL", componentId: "postgresql", shape: "cylinder" },
  },
  {
    id: "orphan",
    type: "canvasNode",
    position: { x: 0, y: 200 },
    data: { label: "Unused Worker", shape: "rectangle" },
  },
];

const EDGES: CanvasEdge[] = [
  { id: "e1", source: "web", target: "api", type: "canvasEdge", data: { protocol: "HTTP" } },
  { id: "e2", source: "api", target: "db", type: "canvasEdge", data: { protocol: "JDBC" } },
];

describe("Architecture Intelligence & Simulation", () => {
  it("detects orphaned nodes and missing observability deterministically", () => {
    const findings = runDeterministicLint(NODES, EDGES);
    expect(findings.some((f) => f.ruleId === "DET-ORPHAN-NODE")).toBe(true);
    expect(findings.some((f) => f.ruleId === "DET-NO-OBSERVABILITY")).toBe(true);
    expect(findings.every((f) => f.source === "deterministic")).toBe(true);
  });

  it("analyzes STRIDE threats for missing auth and cleartext HTTP", () => {
    const threats = analyzeStrideThreats(NODES, EDGES);
    expect(threats.some((t) => t.category === "Spoofing")).toBe(true);
    expect(threats.some((t) => t.category === "Tampering")).toBe(true);
  });

  it("computes upstream and downstream blast radius", () => {
    const blast = computeBlastRadius("api", NODES, EDGES);
    expect(blast.directDownstream).toEqual(["db"]);
    expect(blast.upstreamCallers).toEqual(["web"]);
    expect(blast.affectedNodeIds).toContain("api");
  });

  it("simulates failure scenarios deterministically", () => {
    const sim = simulateFailureScenario("database-unavailable", NODES, EDGES);
    expect(sim.disclaimer).toBe("Simulated Architectural Analysis");
    expect(sim.triggeredNodeIds).toEqual(["db"]);
    expect(sim.affectedNodeIds).toContain("api");
    expect(sim.affectedNodeIds).toContain("web");
  });

  it("computes transparent capacity estimates with disclaimer", () => {
    const est = estimateArchitectureCapacity({
      rps: 1000,
      concurrentUsers: 5000,
      avgPayloadKb: 16,
      dbStorageGb: 200,
      monthlyGrowthPercent: 5,
      availabilityTarget: "99.99%",
      multiRegion: true,
    });
    expect(est.label).toBe("Estimated Architectural Projection (Not Production Telemetry)");
    expect(est.recommendedComputeInstances).toBe(8);
    expect(est.estimatedMonthlyUsdRange.max).toBeGreaterThan(
      est.estimatedMonthlyUsdRange.min
    );
  });
});
