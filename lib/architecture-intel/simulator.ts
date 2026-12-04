import { computeBlastRadius } from "@/lib/architecture-intel/blast-radius";
import { getCatalogComponent } from "@/lib/component-catalog";
import type { CanvasEdge, CanvasNode } from "@/types/canvas";

export type FailureScenarioId =
  | "database-unavailable"
  | "cache-unavailable"
  | "queue-backlog"
  | "api-gateway-failure"
  | "network-partition"
  | "high-traffic"
  | "storage-exhaustion"
  | "service-instance-failure";

export interface FailureSimulationResult {
  disclaimer: "Simulated Architectural Analysis";
  scenarioId: FailureScenarioId;
  triggeredNodeIds: string[];
  affectedNodeIds: string[];
  affectedEdgeIds: string[];
  degradationLevel: "none" | "partial" | "severe" | "outage";
  summary: string;
  recoveryRecommendations: string[];
}

function matchScenarioNodes(
  scenarioId: FailureScenarioId,
  nodes: readonly CanvasNode[]
): CanvasNode[] {
  const workNodes = nodes.filter((n) => n.type !== "containerNode");
  return workNodes.filter((n) => {
    const compId = (n.data?.componentId ?? "").toLowerCase();
    const label = (n.data?.label ?? "").toLowerCase();
    const shape = n.data?.shape ?? "rectangle";
    const cat = n.data?.componentId
      ? getCatalogComponent(n.data.componentId)?.category
      : undefined;

    switch (scenarioId) {
      case "database-unavailable":
      case "storage-exhaustion":
        return (
          cat === "Databases" ||
          cat === "Distributed Storage" ||
          shape === "cylinder" ||
          shape === "database-stack" ||
          /postgres|mysql|mongo|db|storage|s3/.test(label)
        );
      case "cache-unavailable":
        return compId === "redis" || /redis|cache|memcached/.test(label);
      case "queue-backlog":
        return (
          cat === "Messaging" ||
          /kafka|rabbit|sqs|pubsub|queue|broker/.test(label)
        );
      case "api-gateway-failure":
        return (
          compId === "api-gateway" ||
          compId === "nginx" ||
          compId === "traefik" ||
          /gateway|ingress|nginx|proxy/.test(label)
        );
      case "network-partition":
      case "high-traffic":
      case "service-instance-failure":
        return (
          cat === "Compute" ||
          cat === "API Management" ||
          shape === "rectangle" ||
          shape === "pill" ||
          /api|service|server|worker/.test(label)
        );
    }
  });
}

export function simulateFailureScenario(
  scenarioId: FailureScenarioId,
  nodes: readonly CanvasNode[],
  edges: readonly CanvasEdge[]
): FailureSimulationResult {
  const triggered = matchScenarioNodes(scenarioId, nodes);
  if (triggered.length === 0) {
    return {
      disclaimer: "Simulated Architectural Analysis",
      scenarioId,
      triggeredNodeIds: [],
      affectedNodeIds: [],
      affectedEdgeIds: [],
      degradationLevel: "none",
      summary: `No matching components found for "${scenarioId}" in this diagram.`,
      recoveryRecommendations: [
        "Tag components with technology catalog IDs for more accurate simulation.",
      ],
    };
  }

  const allAffectedNodes = new Set<string>();
  const allAffectedEdges = new Set<string>();

  for (const node of triggered) {
    const blast = computeBlastRadius(node.id, nodes, edges);
    for (const id of blast.affectedNodeIds) allAffectedNodes.add(id);
    for (const eid of blast.affectedEdgeIds) allAffectedEdges.add(eid);
  }

  const ratio = allAffectedNodes.size / Math.max(1, nodes.length);
  const degradationLevel =
    ratio >= 0.7 ? "outage" : ratio >= 0.4 ? "severe" : "partial";

  return {
    disclaimer: "Simulated Architectural Analysis",
    scenarioId,
    triggeredNodeIds: triggered.map((n) => n.id),
    affectedNodeIds: Array.from(allAffectedNodes),
    affectedEdgeIds: Array.from(allAffectedEdges),
    degradationLevel,
    summary: `${triggered.length} component(s) triggered "${scenarioId}", impacting ${allAffectedNodes.size} node(s) and ${allAffectedEdges.size} connection(s).`,
    recoveryRecommendations: [
      "Add multi-AZ replicas or circuit breakers around critical dependencies.",
      "Introduce graceful degradation / cached fallbacks for upstream callers.",
    ],
  };
}
