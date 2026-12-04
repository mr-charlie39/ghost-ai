import {
  NODE_SHAPES,
  SHAPE_DEFAULT_SIZES,
  type NodeShape,
  type ShapeSize,
} from "@/types/canvas";

export type ShapeCategory =
  | "Basic"
  | "Flowchart"
  | "Infrastructure"
  | "Containers & Actors";

export const SHAPE_CATEGORIES: readonly ShapeCategory[] = [
  "Basic",
  "Flowchart",
  "Infrastructure",
  "Containers & Actors",
] as const;

export interface ShapeDefinition {
  id: NodeShape;
  label: string;
  category: ShapeCategory;
  description: string;
  defaultSize: ShapeSize;
  minSize: ShapeSize;
  keywords: readonly string[];
  isQuickDock?: boolean;
}

export const SHAPE_REGISTRY: Record<NodeShape, ShapeDefinition> = {
  rectangle: {
    id: "rectangle",
    label: "Rectangle",
    category: "Basic",
    description: "General-purpose service, module, or component",
    defaultSize: SHAPE_DEFAULT_SIZES.rectangle,
    minSize: { width: 80, height: 48 },
    keywords: ["box", "service", "component", "node", "rect"],
    isQuickDock: true,
  },
  pill: {
    id: "pill",
    label: "Pill",
    category: "Basic",
    description: "Process, endpoint, or microservice",
    defaultSize: SHAPE_DEFAULT_SIZES.pill,
    minSize: { width: 80, height: 44 },
    keywords: ["rounded", "process", "endpoint", "api", "service"],
    isQuickDock: true,
  },
  circle: {
    id: "circle",
    label: "Circle",
    category: "Basic",
    description: "Event trigger, start/end state, or connector node",
    defaultSize: SHAPE_DEFAULT_SIZES.circle,
    minSize: { width: 64, height: 64 },
    keywords: ["event", "start", "end", "dot", "trigger"],
    isQuickDock: true,
  },
  diamond: {
    id: "diamond",
    label: "Diamond",
    category: "Flowchart",
    description: "Decision branch, router, or conditional gateway",
    defaultSize: SHAPE_DEFAULT_SIZES.diamond,
    minSize: { width: 80, height: 80 },
    keywords: ["decision", "gateway", "branch", "condition", "if"],
    isQuickDock: true,
  },
  cylinder: {
    id: "cylinder",
    label: "Cylinder",
    category: "Infrastructure",
    description: "Relational database, cache, or persistent store",
    defaultSize: SHAPE_DEFAULT_SIZES.cylinder,
    minSize: { width: 80, height: 80 },
    keywords: ["database", "db", "storage", "sql", "cache", "redis"],
    isQuickDock: true,
  },
  hexagon: {
    id: "hexagon",
    label: "Hexagon",
    category: "Infrastructure",
    description: "External system, API boundary, or microservice",
    defaultSize: SHAPE_DEFAULT_SIZES.hexagon,
    minSize: { width: 88, height: 64 },
    keywords: ["external", "system", "boundary", "service", "hex"],
    isQuickDock: true,
  },
  parallelogram: {
    id: "parallelogram",
    label: "Parallelogram",
    category: "Flowchart",
    description: "Input/output stream or data transformation step",
    defaultSize: SHAPE_DEFAULT_SIZES.parallelogram,
    minSize: { width: 96, height: 48 },
    keywords: ["io", "input", "output", "transform", "etl", "stream"],
  },
  trapezoid: {
    id: "trapezoid",
    label: "Trapezoid",
    category: "Flowchart",
    description: "Filter, manual operation, or pipeline stage",
    defaultSize: SHAPE_DEFAULT_SIZES.trapezoid,
    minSize: { width: 96, height: 48 },
    keywords: ["filter", "stage", "manual", "pipeline", "funnel"],
  },
  triangle: {
    id: "triangle",
    label: "Triangle",
    category: "Flowchart",
    description: "Signal emitter, multiplexer, or traffic split",
    defaultSize: SHAPE_DEFAULT_SIZES.triangle,
    minSize: { width: 72, height: 64 },
    keywords: ["signal", "split", "route", "delta", "alert"],
  },
  subroutine: {
    id: "subroutine",
    label: "Subroutine",
    category: "Flowchart",
    description: "Reusable function, serverless lambda, or shared module",
    defaultSize: SHAPE_DEFAULT_SIZES.subroutine,
    minSize: { width: 96, height: 52 },
    keywords: ["function", "lambda", "module", "worker", "handler"],
  },
  document: {
    id: "document",
    label: "Document",
    category: "Basic",
    description: "Configuration file, artifact, report, or schema",
    defaultSize: SHAPE_DEFAULT_SIZES.document,
    minSize: { width: 88, height: 64 },
    keywords: ["doc", "config", "yaml", "json", "spec", "report"],
  },
  folder: {
    id: "folder",
    label: "Folder",
    category: "Basic",
    description: "Package, repository, or object storage bucket",
    defaultSize: SHAPE_DEFAULT_SIZES.folder,
    minSize: { width: 88, height: 64 },
    keywords: ["bucket", "s3", "repo", "package", "directory"],
  },
  shield: {
    id: "shield",
    label: "Shield",
    category: "Infrastructure",
    description: "Security guard, WAF, firewall, or auth boundary",
    defaultSize: SHAPE_DEFAULT_SIZES.shield,
    minSize: { width: 80, height: 80 },
    keywords: ["security", "waf", "firewall", "auth", "guard", "iam"],
  },
  cloud: {
    id: "cloud",
    label: "Cloud",
    category: "Infrastructure",
    description: "Cloud provider, CDN, or managed SaaS platform",
    defaultSize: SHAPE_DEFAULT_SIZES.cloud,
    minSize: { width: 110, height: 68 },
    keywords: ["aws", "gcp", "azure", "saas", "internet", "cdn"],
  },
  "database-stack": {
    id: "database-stack",
    label: "Database Stack",
    category: "Infrastructure",
    description: "Replicated cluster, sharded store, or data warehouse",
    defaultSize: SHAPE_DEFAULT_SIZES["database-stack"],
    minSize: { width: 88, height: 96 },
    keywords: ["cluster", "replica", "sharded", "warehouse", "postgres"],
  },
  ring: {
    id: "ring",
    label: "Ring",
    category: "Infrastructure",
    description: "Service mesh, consistent hash ring, or event loop",
    defaultSize: SHAPE_DEFAULT_SIZES.ring,
    minSize: { width: 76, height: 76 },
    keywords: ["mesh", "loop", "cluster", "ring", "consul"],
  },
  "server-rack": {
    id: "server-rack",
    label: "Server Rack",
    category: "Infrastructure",
    description: "Compute host, VM cluster, or bare-metal server",
    defaultSize: SHAPE_DEFAULT_SIZES["server-rack"],
    minSize: { width: 84, height: 96 },
    keywords: ["server", "host", "vm", "ec2", "compute", "rack"],
  },
  "kubernetes-pod": {
    id: "kubernetes-pod",
    label: "Kubernetes Pod",
    category: "Infrastructure",
    description: "Containerized workload or Kubernetes pod",
    defaultSize: SHAPE_DEFAULT_SIZES["kubernetes-pod"],
    minSize: { width: 92, height: 80 },
    keywords: ["k8s", "kubernetes", "pod", "container", "docker"],
  },
  actor: {
    id: "actor",
    label: "Actor",
    category: "Containers & Actors",
    description: "End user, client persona, or external operator",
    defaultSize: SHAPE_DEFAULT_SIZES.actor,
    minSize: { width: 64, height: 88 },
    keywords: ["user", "client", "person", "admin", "customer"],
  },
  "group-container": {
    id: "group-container",
    label: "Group Container",
    category: "Containers & Actors",
    description: "Logical boundary, VPC, subnet, or architecture frame",
    defaultSize: SHAPE_DEFAULT_SIZES["group-container"],
    minSize: { width: 160, height: 120 },
    keywords: ["group", "boundary", "vpc", "subnet", "frame", "zone"],
  },
};

export const ALL_SHAPE_DEFINITIONS: readonly ShapeDefinition[] = NODE_SHAPES.map(
  (id) => SHAPE_REGISTRY[id]
);

export const QUICK_DOCK_SHAPES: readonly ShapeDefinition[] =
  ALL_SHAPE_DEFINITIONS.filter((s) => s.isQuickDock);

export function getShapeDefinition(shape: NodeShape): ShapeDefinition {
  return SHAPE_REGISTRY[shape] ?? SHAPE_REGISTRY.rectangle;
}

export function searchShapes(
  query: string,
  category?: ShapeCategory | "All"
): ShapeDefinition[] {
  const normalized = query.trim().toLowerCase();
  return ALL_SHAPE_DEFINITIONS.filter((item) => {
    if (category && category !== "All" && item.category !== category) {
      return false;
    }
    if (!normalized) return true;
    return (
      item.label.toLowerCase().includes(normalized) ||
      item.id.toLowerCase().includes(normalized) ||
      item.description.toLowerCase().includes(normalized) ||
      item.keywords.some((kw) => kw.includes(normalized))
    );
  });
}
