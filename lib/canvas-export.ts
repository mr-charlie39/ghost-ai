import { runDeterministicLint } from "@/lib/architecture-intel/linter";
import { analyzeStrideThreats } from "@/lib/architecture-intel/stride";
import {
  CANVAS_SCHEMA_VERSION,
  type CanvasEdge,
  type CanvasNode,
  type NodeShape,
} from "@/types/canvas";

export type ExportFormat =
  | "png"
  | "svg"
  | "mermaid"
  | "docker-compose"
  | "terraform"
  | "json"
  | "plantuml"
  | "markdown-report";

export interface GeneratedExportResult {
  content: string;
  filename: string;
  mimeType: string;
  warnings: string[];
  supportedCount: number;
  totalCount: number;
}

function sanitizeMermaidId(rawId: string, index: number): string {
  const cleaned = rawId.replace(/[^a-zA-Z0-9_]/g, "_");
  if (!cleaned || /^[0-9]/.test(cleaned)) {
    return `node_${index}_${cleaned}`;
  }
  return cleaned;
}

function escapeMermaidLabel(label: string): string {
  return label
    .replace(/"/g, "'")
    .replace(/[\r\n]+/g, " ")
    .replace(/[[\]{}()]/g, "")
    .trim();
}

function wrapMermaidShape(id: string, label: string, shape?: NodeShape): string {
  const safeLabel = escapeMermaidLabel(label) || id;
  switch (shape) {
    case "diamond":
      return `${id}{"${safeLabel}"}`;
    case "circle":
      return `${id}(("${safeLabel}"))`;
    case "ring":
      return `${id}((("${safeLabel}")))`;
    case "pill":
      return `${id}(["${safeLabel}"])`;
    case "cylinder":
    case "database-stack":
      return `${id}[("${safeLabel}")]`;
    case "hexagon":
    case "kubernetes-pod":
      return `${id}{{"${safeLabel}"}}`;
    case "parallelogram":
      return `${id}[/"${safeLabel}"/]`;
    case "trapezoid":
      return `${id}[/"${safeLabel}"\\]`;
    case "subroutine":
      return `${id}[["${safeLabel}"]]`;
    case "rectangle":
    default:
      return `${id}["${safeLabel}"]`;
  }
}

export function exportToMermaid(
  nodes: readonly CanvasNode[],
  edges: readonly CanvasEdge[],
  direction: "LR" | "TB" = "LR"
): GeneratedExportResult {
  const warnings: string[] = [];
  if (nodes.length === 0) {
    warnings.push("Canvas is empty; generated diagram has no nodes.");
  }

  const sortedNodes = [...nodes].sort((a, b) => a.id.localeCompare(b.id));
  const idMap = new Map<string, string>();
  sortedNodes.forEach((node, idx) => {
    idMap.set(node.id, sanitizeMermaidId(node.id, idx));
  });

  const lines: string[] = [`flowchart ${direction}`];
  for (const node of sortedNodes) {
    const mermaidId = idMap.get(node.id)!;
    const label = node.data?.label?.trim() || node.id;
    lines.push(`  ${wrapMermaidShape(mermaidId, label, node.data?.shape)}`);
  }

  const sortedEdges = [...edges].sort((a, b) => a.id.localeCompare(b.id));
  for (const edge of sortedEdges) {
    const src = idMap.get(edge.source);
    const tgt = idMap.get(edge.target);
    if (!src || !tgt) {
      warnings.push(`Skipped edge "${edge.id}" referencing missing node.`);
      continue;
    }
    const edgeLabel = edge.data?.label?.trim();
    if (edgeLabel) {
      lines.push(`  ${src} -->|"${escapeMermaidLabel(edgeLabel)}"| ${tgt}`);
    } else {
      lines.push(`  ${src} --> ${tgt}`);
    }
  }

  return {
    content: lines.join("\n"),
    filename: "architecture.mmd",
    mimeType: "text/plain; charset=utf-8",
    warnings,
    supportedCount: nodes.length,
    totalCount: nodes.length,
  };
}

function slugifyServiceName(label: string, fallback: string): string {
  const slug = label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || fallback;
}

type ComponentKind =
  | "postgres"
  | "redis"
  | "mongo"
  | "kafka"
  | "gateway"
  | "service"
  | "storage"
  | "unknown";

function classifyComponent(node: CanvasNode): ComponentKind {
  const label = (node.data?.label ?? "").toLowerCase();
  const shape = node.data?.shape ?? "rectangle";

  if (/postgres|pg|sql|rds|database|db/.test(label) && !/mongo|redis/.test(label)) {
    return "postgres";
  }
  if (/redis|cache|memcached/.test(label)) return "redis";
  if (/mongo|nosql|document/.test(label)) return "mongo";
  if (/kafka|rabbit|queue|sqs|broker|event/.test(label)) return "kafka";
  if (/gateway|nginx|proxy|load balancer|lb|cdn/.test(label) || shape === "diamond") {
    return "gateway";
  }
  if (/s3|blob|bucket|object storage|minio/.test(label)) return "storage";
  if (/api|service|server|worker|auth|backend|frontend|web|app/.test(label) || shape === "pill") {
    return "service";
  }
  if (shape === "cylinder") return "postgres";
  return "unknown";
}

export function exportToDockerCompose(
  nodes: readonly CanvasNode[],
  edges: readonly CanvasEdge[]
): GeneratedExportResult {
  const warnings: string[] = [
    "Starter configuration only: replace all ${PLACEHOLDER} secrets and build contexts before running in production.",
  ];

  if (nodes.length === 0) {
    warnings.push("Canvas is empty; no services could be generated.");
    return {
      content: "# Empty canvas — add components to generate docker-compose.yml\nservices: {}\n",
      filename: "docker-compose.yml",
      mimeType: "text/yaml; charset=utf-8",
      warnings,
      supportedCount: 0,
      totalCount: 0,
    };
  }

  const nameById = new Map<string, string>();
  const usedNames = new Set<string>();
  const sortedNodes = [...nodes].sort((a, b) => a.id.localeCompare(b.id));

  sortedNodes.forEach((node, idx) => {
    const base = slugifyServiceName(node.data?.label || "", `service-${idx + 1}`);
    let name = base;
    let suffix = 2;
    while (usedNames.has(name)) {
      name = `${base}-${suffix++}`;
    }
    usedNames.add(name);
    nameById.set(node.id, name);
  });

  const depsById = new Map<string, string[]>();
  for (const edge of edges) {
    const tgtName = nameById.get(edge.target);
    if (!tgtName) continue;
    const list = depsById.get(edge.source) ?? [];
    if (!list.includes(tgtName)) list.push(tgtName);
    depsById.set(edge.source, list);
  }

  const lines: string[] = [
    "# Generated by Ghost AI — Starter Docker Compose Configuration",
    "# WARNING: Review images, ports, networks, and replace placeholder secrets before deployment.",
    "services:",
  ];

  let supportedCount = 0;
  let nextAppPort = 3000;

  for (const node of sortedNodes) {
    const serviceName = nameById.get(node.id)!;
    const kind = classifyComponent(node);
    const deps = depsById.get(node.id) ?? [];

    if (kind === "unknown") {
      warnings.push(
        `Component "${node.data?.label || node.id}" has no exact container mapping; generated a placeholder service.`
      );
    } else {
      supportedCount += 1;
    }

    lines.push(`  ${serviceName}:`);
    switch (kind) {
      case "postgres":
        lines.push(`    image: postgres:16-alpine`);
        lines.push(`    environment:`);
        lines.push(`      POSTGRES_USER: \${POSTGRES_USER:-appuser}`);
        lines.push(`      POSTGRES_PASSWORD: \${POSTGRES_PASSWORD:?Set POSTGRES_PASSWORD}`);
        lines.push(`      POSTGRES_DB: \${POSTGRES_DB:-appdb}`);
        lines.push(`    ports:`);
        lines.push(`      - "5432:5432"`);
        break;
      case "redis":
        lines.push(`    image: redis:7-alpine`);
        lines.push(`    ports:`);
        lines.push(`      - "6379:6379"`);
        break;
      case "mongo":
        lines.push(`    image: mongo:7`);
        lines.push(`    environment:`);
        lines.push(`      MONGO_INITDB_ROOT_USERNAME: \${MONGO_USER:?Set MONGO_USER}`);
        lines.push(`      MONGO_INITDB_ROOT_PASSWORD: \${MONGO_PASSWORD:?Set MONGO_PASSWORD}`);
        lines.push(`    ports:`);
        lines.push(`      - "27017:27017"`);
        break;
      case "kafka":
        lines.push(`    image: rabbitmq:3-management-alpine # Replace with Kafka/Redpanda if required`);
        lines.push(`    ports:`);
        lines.push(`      - "5672:5672"`);
        lines.push(`      - "15672:15672"`);
        break;
      case "gateway":
        lines.push(`    image: nginx:alpine`);
        lines.push(`    ports:`);
        lines.push(`      - "80:80"`);
        break;
      case "storage":
        lines.push(`    image: minio/minio:latest`);
        lines.push(`    command: server /data --console-address ":9001"`);
        lines.push(`    environment:`);
        lines.push(`      MINIO_ROOT_USER: \${MINIO_ROOT_USER:?Set MINIO_ROOT_USER}`);
        lines.push(`      MINIO_ROOT_PASSWORD: \${MINIO_ROOT_PASSWORD:?Set MINIO_ROOT_PASSWORD}`);
        lines.push(`    ports:`);
        lines.push(`      - "9000:9000"`);
        break;
      case "service":
      case "unknown":
        lines.push(`    build:`);
        lines.push(`      context: ./${serviceName} # TODO: verify service directory`);
        lines.push(`    ports:`);
        lines.push(`      - "${nextAppPort}:${nextAppPort}"`);
        nextAppPort += 1;
        break;
    }

    if (deps.length > 0) {
      lines.push(`    depends_on:`);
      for (const dep of deps.sort()) {
        lines.push(`      - ${dep}`);
      }
    }
  }

  return {
    content: lines.join("\n") + "\n",
    filename: "docker-compose.yml",
    mimeType: "text/yaml; charset=utf-8",
    warnings,
    supportedCount,
    totalCount: sortedNodes.length,
  };
}

export function exportToTerraform(
  nodes: readonly CanvasNode[]
): GeneratedExportResult {
  const warnings: string[] = [
    "Starter Terraform template only: configure provider credentials, state backend, VPC CIDRs, and run `terraform validate` + `terraform plan` before applying.",
  ];

  if (nodes.length === 0) {
    warnings.push("Canvas is empty; no Terraform resources could be generated.");
  }

  const lines: string[] = [
    "# Generated by Ghost AI — Starter Terraform Configuration",
    "# WARNING: Not production-ready without security group, IAM, and variable review.",
    "",
    "terraform {",
    '  required_version = ">= 1.6.0"',
    "  required_providers {",
    "    aws = {",
    '      source  = "hashicorp/aws"',
    '      version = "~> 5.0"',
    "    }",
    "  }",
    "}",
    "",
    'variable "aws_region" {',
    "  type    = string",
    '  default = "us-east-1"',
    "}",
    "",
    'variable "project_name" {',
    "  type        = string",
    '  description = "Project prefix for resource naming"',
    "}",
    "",
    'provider "aws" {',
    "  region = var.aws_region",
    "}",
    "",
  ];

  let supportedCount = 0;
  const sortedNodes = [...nodes].sort((a, b) => a.id.localeCompare(b.id));
  const usedTfNames = new Set<string>();

  sortedNodes.forEach((node, idx) => {
    const kind = classifyComponent(node);
    const baseTf = slugifyServiceName(node.data?.label || "", `res_${idx + 1}`).replace(
      /-/g,
      "_"
    );
    let tfName = /^[a-z]/.test(baseTf) ? baseTf : `res_${baseTf}`;
    let counter = 2;
    while (usedTfNames.has(tfName)) {
      tfName = `${tfName}_${counter++}`;
    }
    usedTfNames.add(tfName);

    switch (kind) {
      case "postgres":
        supportedCount += 1;
        lines.push(`# Component: ${node.data?.label || node.id}`);
        lines.push(`resource "aws_db_instance" "${tfName}" {`);
        lines.push(`  identifier        = "\${var.project_name}-${tfName}"`);
        lines.push(`  engine            = "postgres"`);
        lines.push(`  instance_class    = "db.t4g.micro"`);
        lines.push(`  allocated_storage = 20`);
        lines.push(`  username          = "appuser"`);
        lines.push(`  manage_master_user_password = true`);
        lines.push(`  skip_final_snapshot         = false`);
        lines.push(`}`);
        lines.push("");
        break;
      case "redis":
        supportedCount += 1;
        lines.push(`# Component: ${node.data?.label || node.id}`);
        lines.push(`resource "aws_elasticache_cluster" "${tfName}" {`);
        lines.push(`  cluster_id           = "\${var.project_name}-${tfName}"`);
        lines.push(`  engine               = "redis"`);
        lines.push(`  node_type            = "cache.t4g.micro"`);
        lines.push(`  num_cache_nodes      = 1`);
        lines.push(`}`);
        lines.push("");
        break;
      case "storage":
        supportedCount += 1;
        lines.push(`# Component: ${node.data?.label || node.id}`);
        lines.push(`resource "aws_s3_bucket" "${tfName}" {`);
        lines.push(`  bucket_prefix = "\${var.project_name}-${tfName}-"`);
        lines.push(`}`);
        lines.push("");
        break;
      case "kafka":
        supportedCount += 1;
        lines.push(`# Component: ${node.data?.label || node.id}`);
        lines.push(`resource "aws_sqs_queue" "${tfName}" {`);
        lines.push(`  name = "\${var.project_name}-${tfName}"`);
        lines.push(`}`);
        lines.push("");
        break;
      case "gateway":
        supportedCount += 1;
        lines.push(`# Component: ${node.data?.label || node.id}`);
        lines.push(`resource "aws_apigatewayv2_api" "${tfName}" {`);
        lines.push(`  name          = "\${var.project_name}-${tfName}"`);
        lines.push(`  protocol_type = "HTTP"`);
        lines.push(`}`);
        lines.push("");
        break;
      case "service":
        supportedCount += 1;
        lines.push(`# Component: ${node.data?.label || node.id}`);
        lines.push(`resource "aws_ecs_service" "${tfName}" {`);
        lines.push(`  name          = "\${var.project_name}-${tfName}"`);
        lines.push(`  # TODO: Attach cluster, task_definition, and network_configuration`);
        lines.push(`  desired_count = 1`);
        lines.push(`}`);
        lines.push("");
        break;
      default:
        warnings.push(
          `Component "${node.data?.label || node.id}" has no direct AWS Terraform mapping; skipped.`
        );
        lines.push(`# Unsupported component skipped: ${node.data?.label || node.id}`);
        lines.push("");
        break;
    }
  });

  return {
    content: lines.join("\n"),
    filename: "main.tf",
    mimeType: "text/plain; charset=utf-8",
    warnings,
    supportedCount,
    totalCount: sortedNodes.length,
  };
}

export function exportToJsonModel(
  nodes: readonly CanvasNode[],
  edges: readonly CanvasEdge[]
): GeneratedExportResult {
  const doc = {
    schemaVersion: CANVAS_SCHEMA_VERSION,
    nodes,
    edges,
  };
  return {
    content: JSON.stringify(doc, null, 2),
    filename: "architecture.ghost.json",
    mimeType: "application/json; charset=utf-8",
    warnings: [],
    supportedCount: nodes.length,
    totalCount: nodes.length,
  };
}

export function exportToPlantUml(
  nodes: readonly CanvasNode[],
  edges: readonly CanvasEdge[]
): GeneratedExportResult {
  const sortedNodes = [...nodes].sort((a, b) => a.id.localeCompare(b.id));
  const idMap = new Map<string, string>();
  sortedNodes.forEach((n, idx) => {
    idMap.set(n.id, sanitizeMermaidId(n.id, idx));
  });

  const lines: string[] = ["@startuml", "skinparam monochrome true"];
  for (const node of sortedNodes) {
    const pid = idMap.get(node.id)!;
    const label = escapeMermaidLabel(node.data?.label || node.id);
    const keyword =
      node.data?.shape === "cylinder" || node.data?.shape === "database-stack"
        ? "database"
        : node.data?.shape === "cloud"
          ? "cloud"
          : node.data?.shape === "actor"
            ? "actor"
            : "component";
    lines.push(`${keyword} "${label}" as ${pid}`);
  }

  for (const edge of [...edges].sort((a, b) => a.id.localeCompare(b.id))) {
    const src = idMap.get(edge.source);
    const tgt = idMap.get(edge.target);
    if (!src || !tgt) continue;
    const lbl = edge.data?.label?.trim();
    lines.push(lbl ? `${src} --> ${tgt} : ${lbl}` : `${src} --> ${tgt}`);
  }

  lines.push("@enduml");
  return {
    content: lines.join("\n"),
    filename: "architecture.puml",
    mimeType: "text/plain; charset=utf-8",
    warnings: [],
    supportedCount: sortedNodes.length,
    totalCount: sortedNodes.length,
  };
}

export function exportToMarkdownReport(
  nodes: readonly CanvasNode[],
  edges: readonly CanvasEdge[],
  projectTitle = "System Architecture Report"
): GeneratedExportResult {
  const lint = runDeterministicLint(nodes, edges);
  const stride = analyzeStrideThreats(nodes, edges);

  const lines: string[] = [
    `# ${projectTitle}`,
    "",
    `Generated: ${new Date().toISOString()}`,
    "",
    "## Summary",
    `- Components: ${nodes.length}`,
    `- Connections: ${edges.length}`,
    "",
    "## Components",
    ...nodes.map(
      (n) =>
        `- **${n.data?.label || n.id}** (\`${n.data?.shape ?? "rectangle"}\`${n.data?.componentId ? `, \`${n.data.componentId}\`` : ""})`
    ),
    "",
    "## Deterministic Lint Findings",
    ...(lint.length === 0
      ? ["- No deterministic rule violations detected."]
      : lint.map(
          (f) => `- **[${f.severity.toUpperCase()}] ${f.title}** (\`${f.ruleId}\`): ${f.description}`
        )),
    "",
    "## STRIDE Threat Assessment",
    ...(stride.length === 0
      ? ["- No STRIDE threats triggered."]
      : stride.map(
          (t) => `- **${t.category} (${t.severity}) — ${t.title}**: ${t.mitigation}`
        )),
  ];

  return {
    content: lines.join("\n"),
    filename: "architecture-report.md",
    mimeType: "text/markdown; charset=utf-8",
    warnings: [],
    supportedCount: nodes.length,
    totalCount: nodes.length,
  };
}
