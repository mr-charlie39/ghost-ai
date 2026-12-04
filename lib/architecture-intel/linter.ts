import { getCatalogComponent } from "@/lib/component-catalog";
import type { CanvasEdge, CanvasNode } from "@/types/canvas";

export type LintSeverity = "critical" | "warning" | "info";

export interface LintFinding {
  ruleId: string;
  source: "deterministic";
  severity: LintSeverity;
  title: string;
  description: string;
  affectedNodeIds: string[];
  affectedEdgeIds: string[];
  remediation: string;
}

function detectCycles(
  nodes: readonly CanvasNode[],
  edges: readonly CanvasEdge[]
): string[][] {
  const adj = new Map<string, string[]>();
  for (const n of nodes) adj.set(n.id, []);
  for (const e of edges) {
    adj.get(e.source)?.push(e.target);
  }

  const visited = new Set<string>();
  const stack = new Set<string>();
  const path: string[] = [];
  const cycles: string[][] = [];

  function dfs(u: string) {
    visited.add(u);
    stack.add(u);
    path.push(u);

    for (const v of adj.get(u) ?? []) {
      if (!visited.has(v)) {
        dfs(v);
      } else if (stack.has(v)) {
        const idx = path.indexOf(v);
        if (idx !== -1) {
          cycles.push(path.slice(idx));
        }
      }
    }

    path.pop();
    stack.delete(u);
  }

  for (const n of nodes) {
    if (!visited.has(n.id)) dfs(n.id);
  }
  return cycles;
}

export function runDeterministicLint(
  nodes: readonly CanvasNode[],
  edges: readonly CanvasEdge[]
): LintFinding[] {
  const findings: LintFinding[] = [];
  const workNodes = nodes.filter((n) => n.type !== "containerNode");
  if (workNodes.length === 0) return findings;

  const connected = new Set<string>();
  const inDegree = new Map<string, number>();
  for (const e of edges) {
    connected.add(e.source);
    connected.add(e.target);
    inDegree.set(e.target, (inDegree.get(e.target) ?? 0) + 1);
  }

  // 1. Orphaned nodes
  const orphans = workNodes.filter((n) => !connected.has(n.id));
  if (orphans.length > 0) {
    findings.push({
      ruleId: "DET-ORPHAN-NODE",
      source: "deterministic",
      severity: "warning",
      title: "Orphaned components detected",
      description: `${orphans.length} component(s) have no incoming or outgoing connections.`,
      affectedNodeIds: orphans.map((n) => n.id),
      affectedEdgeIds: [],
      remediation: "Connect isolated components or remove unused nodes.",
    });
  }

  // 2. Circular dependencies
  const cycles = detectCycles(workNodes, edges);
  if (cycles.length > 0) {
    const cycleNodes = Array.from(new Set(cycles.flat()));
    findings.push({
      ruleId: "DET-CIRCULAR-DEP",
      source: "deterministic",
      severity: "critical",
      title: "Circular dependency detected",
      description: `Found ${cycles.length} dependency cycle(s) across ${cycleNodes.length} node(s).`,
      affectedNodeIds: cycleNodes,
      affectedEdgeIds: [],
      remediation:
        "Break synchronous cycles using an event bus, message queue, or dependency inversion.",
    });
  }

  // 3. Direct client/external to database
  const nodeMap = new Map(workNodes.map((n) => [n.id, n]));
  const directDbEdges: CanvasEdge[] = [];
  for (const edge of edges) {
    const src = nodeMap.get(edge.source);
    const tgt = nodeMap.get(edge.target);
    if (!src || !tgt) continue;
    const srcComp = src.data?.componentId
      ? getCatalogComponent(src.data.componentId)
      : undefined;
    const tgtComp = tgt.data?.componentId
      ? getCatalogComponent(tgt.data.componentId)
      : undefined;
    const isClient =
      srcComp?.category === "Frontend Technologies" ||
      src.data?.shape === "actor";
    const isDb =
      tgtComp?.category === "Databases" ||
      tgt.data?.shape === "cylinder" ||
      tgt.data?.shape === "database-stack";
    if (isClient && isDb) {
      directDbEdges.push(edge);
    }
  }
  if (directDbEdges.length > 0) {
    findings.push({
      ruleId: "DET-DIRECT-CLIENT-DB",
      source: "deterministic",
      severity: "critical",
      title: "Direct client-to-database connection",
      description:
        "A frontend or external actor connects directly to a database without an API or auth boundary.",
      affectedNodeIds: Array.from(
        new Set(directDbEdges.flatMap((e) => [e.source, e.target]))
      ),
      affectedEdgeIds: directDbEdges.map((e) => e.id),
      remediation:
        "Route client traffic through an API Gateway and backend service.",
    });
  }

  // 4. Missing observability
  const hasObservability = workNodes.some((n) => {
    const comp = n.data?.componentId
      ? getCatalogComponent(n.data.componentId)
      : undefined;
    const label = (n.data?.label ?? "").toLowerCase();
    return (
      comp?.category === "Monitoring & Observability" ||
      /prometheus|grafana|datadog|log|metrics|tracing/.test(label)
    );
  });
  if (workNodes.length >= 3 && !hasObservability) {
    findings.push({
      ruleId: "DET-NO-OBSERVABILITY",
      source: "deterministic",
      severity: "info",
      title: "No observability components",
      description:
        "The architecture has 3+ components but no monitoring, metrics, or logging node.",
      affectedNodeIds: [],
      affectedEdgeIds: [],
      remediation:
        "Add Prometheus, Grafana, Datadog, or a centralized log collector.",
    });
  }

  // 5. Potential Single Point of Failure (high in-degree >= 3)
  const spofNodes = workNodes.filter((n) => (inDegree.get(n.id) ?? 0) >= 3);
  if (spofNodes.length > 0) {
    findings.push({
      ruleId: "DET-POTENTIAL-SPOF",
      source: "deterministic",
      severity: "warning",
      title: "High-fan-in single point of failure",
      description: `${spofNodes.length} component(s) serve 3+ upstream callers without an explicit replica/cluster indicator.`,
      affectedNodeIds: spofNodes.map((n) => n.id),
      affectedEdgeIds: [],
      remediation:
        "Introduce horizontal replicas, load balancing, or failover clustering.",
    });
  }

  return findings;
}
