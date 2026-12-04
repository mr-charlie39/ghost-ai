import { getCatalogComponent } from "@/lib/component-catalog";
import type { CanvasEdge, CanvasNode } from "@/types/canvas";

export type StrideCategory =
  | "Spoofing"
  | "Tampering"
  | "Repudiation"
  | "Information Disclosure"
  | "Denial of Service"
  | "Elevation of Privilege";

export type ThreatStatus = "unresolved" | "mitigated" | "accepted";

export interface StrideThreat {
  id: string;
  category: StrideCategory;
  severity: "high" | "medium" | "low";
  title: string;
  evidence: string;
  affectedNodeIds: string[];
  affectedEdgeIds: string[];
  mitigation: string;
  status: ThreatStatus;
}

export function analyzeStrideThreats(
  nodes: readonly CanvasNode[],
  edges: readonly CanvasEdge[]
): StrideThreat[] {
  const threats: StrideThreat[] = [];
  const workNodes = nodes.filter((n) => n.type !== "containerNode");
  if (workNodes.length === 0) return threats;

  const hasAuth = workNodes.some((n) => {
    const comp = n.data?.componentId
      ? getCatalogComponent(n.data.componentId)
      : undefined;
    const label = (n.data?.label ?? "").toLowerCase();
    return (
      comp?.category === "Authentication & Security" ||
      /auth|oauth|jwt|clerk|idp|iam/.test(label)
    );
  });

  if (!hasAuth && workNodes.length >= 2) {
    threats.push({
      id: "stride-spoofing-no-auth",
      category: "Spoofing",
      severity: "high",
      title: "Missing authentication / identity boundary",
      evidence: "No authentication or identity provider component detected.",
      affectedNodeIds: workNodes.slice(0, 3).map((n) => n.id),
      affectedEdgeIds: [],
      mitigation: "Introduce an Identity Provider, OAuth 2.0, or JWT verification layer.",
      status: "unresolved",
    });
  }

  const unencryptedEdges = edges.filter((e) => {
    const proto = (e.data?.protocol ?? "").toUpperCase();
    return proto === "HTTP" || proto === "TCP" || proto === "UDP";
  });
  if (unencryptedEdges.length > 0) {
    threats.push({
      id: "stride-tampering-cleartext",
      category: "Tampering",
      severity: "medium",
      title: "Cleartext transport protocol specified",
      evidence: `${unencryptedEdges.length} connection(s) use HTTP/TCP/UDP without TLS.`,
      affectedNodeIds: [],
      affectedEdgeIds: unencryptedEdges.map((e) => e.id),
      mitigation: "Upgrade transport protocols to HTTPS, gRPC over TLS, or mTLS.",
      status: "unresolved",
    });
  }

  const dbNodes = workNodes.filter((n) => {
    const comp = n.data?.componentId
      ? getCatalogComponent(n.data.componentId)
      : undefined;
    return (
      comp?.category === "Databases" ||
      n.data?.shape === "cylinder" ||
      n.data?.shape === "database-stack"
    );
  });
  if (dbNodes.length > 0) {
    threats.push({
      id: "stride-info-disclosure-db",
      category: "Information Disclosure",
      severity: "medium",
      title: "Sensitive data store exposure review",
      evidence: `${dbNodes.length} persistent data store(s) present in architecture.`,
      affectedNodeIds: dbNodes.map((n) => n.id),
      affectedEdgeIds: [],
      mitigation: "Enforce encryption at rest, least-privilege IAM, and private subnet isolation.",
      status: "unresolved",
    });
  }

  const hasWafOrGateway = workNodes.some((n) => {
    const id = n.data?.componentId ?? "";
    const label = (n.data?.label ?? "").toLowerCase();
    return (
      id === "waf" ||
      id === "firewall" ||
      id === "api-gateway" ||
      /waf|firewall|gateway|rate limit/.test(label)
    );
  });
  if (!hasWafOrGateway && workNodes.length >= 2) {
    threats.push({
      id: "stride-dos-no-edge-protection",
      category: "Denial of Service",
      severity: "medium",
      title: "No WAF or rate-limiting gateway detected",
      evidence: "Public or service entrypoints lack an explicit WAF or API Gateway.",
      affectedNodeIds: [],
      affectedEdgeIds: [],
      mitigation: "Add a WAF, CDN, or API Gateway with rate limiting.",
      status: "unresolved",
    });
  }

  return threats;
}
