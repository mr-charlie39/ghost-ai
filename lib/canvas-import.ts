import { parseAndMigrateCanvasDocument } from "@/lib/canvas-migration";
import { computeAutoLayout } from "@/lib/canvas-layout";
import {
  DEFAULT_NODE_COLOR,
  DEFAULT_NODE_TEXT_COLOR,
  SHAPE_DEFAULT_SIZES,
  type CanvasEdge,
  type CanvasNode,
  type NodeShape,
} from "@/types/canvas";

export interface ImportPreviewResult {
  nodes: CanvasNode[];
  edges: CanvasEdge[];
  warnings: string[];
  format: "mermaid" | "docker-compose" | "json";
}

function parseMermaidToken(token: string): {
  id: string;
  label: string;
  shape: NodeShape;
} {
  const trimmed = token.trim();
  const patterns: Array<{ regex: RegExp; shape: NodeShape }> = [
    { regex: /^([a-zA-Z0-9_-]+)\[\("([^"]+)"\)\]$/, shape: "cylinder" },
    { regex: /^([a-zA-Z0-9_-]+)\(\("([^"]+)"\)\)$/, shape: "circle" },
    { regex: /^([a-zA-Z0-9_-]+)\(\["([^"]+)"\]\)$/, shape: "pill" },
    { regex: /^([a-zA-Z0-9_-]+)\{\{"([^"]+)"\}\}$/, shape: "hexagon" },
    { regex: /^([a-zA-Z0-9_-]+)\{"([^"]+)"\}$/, shape: "diamond" },
    { regex: /^([a-zA-Z0-9_-]+)\["([^"]+)"\]$/, shape: "rectangle" },
  ];

  for (const { regex, shape } of patterns) {
    const match = regex.exec(trimmed);
    if (match) {
      return { id: match[1], label: match[2], shape };
    }
  }

  const plainId = trimmed.replace(/[^a-zA-Z0-9_-]/g, "") || "node";
  return { id: plainId, label: plainId, shape: "rectangle" };
}

export function importFromMermaid(source: string): ImportPreviewResult {
  const warnings: string[] = [];
  const nodeMap = new Map<string, CanvasNode>();
  const edges: CanvasEdge[] = [];

  const lines = source.split(/\r?\n/);
  let edgeCount = 0;

  const ensureNode = (token: string) => {
    const parsed = parseMermaidToken(token);
    if (!nodeMap.has(parsed.id)) {
      const size = SHAPE_DEFAULT_SIZES[parsed.shape];
      nodeMap.set(parsed.id, {
        id: parsed.id,
        type: "canvasNode",
        position: { x: 0, y: 0 },
        width: size.width,
        height: size.height,
        style: { width: size.width, height: size.height },
        data: {
          label: parsed.label,
          shape: parsed.shape,
          color: DEFAULT_NODE_COLOR,
          textColor: DEFAULT_NODE_TEXT_COLOR,
        },
      });
    }
    return parsed.id;
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("%%") || /^(flowchart|graph)\s+/i.test(line)) {
      continue;
    }

    const edgeMatch =
      /^(.+?)\s*(?:-->|-\.->|==>)\s*(?:\|"([^"]*)"\|\s*)?(.+)$/.exec(line);
    if (edgeMatch) {
      const srcId = ensureNode(edgeMatch[1]);
      const edgeLabel = edgeMatch[2]?.trim();
      const tgtId = ensureNode(edgeMatch[3]);
      edgeCount += 1;
      edges.push({
        id: `mmd-edge-${edgeCount}`,
        source: srcId,
        target: tgtId,
        type: "canvasEdge",
        data: {
          label: edgeLabel,
          lineStyle: line.includes("-.->") ? "dashed" : "solid",
          direction: "forward",
          routing: "smoothstep",
        },
      });
      continue;
    }

    if (/^[a-zA-Z0-9_-]+[\[\(\{]/.test(line)) {
      ensureNode(line);
    } else {
      warnings.push(`Skipped unsupported Mermaid line: "${line}"`);
    }
  }

  const layouted = computeAutoLayout(Array.from(nodeMap.values()), edges, {
    direction: "LR",
  });

  return {
    nodes: layouted,
    edges,
    warnings,
    format: "mermaid",
  };
}

export function importFromDockerCompose(source: string): ImportPreviewResult {
  const warnings: string[] = [];
  const lines = source.split(/\r?\n/);
  const services = new Map<
    string,
    { image?: string; dependsOn: string[] }
  >();

  let inServices = false;
  let currentService: string | null = null;
  let inDependsOn = false;

  for (const rawLine of lines) {
    if (!rawLine.trim() || rawLine.trim().startsWith("#")) continue;

    if (/^services:\s*$/.test(rawLine.trim())) {
      inServices = true;
      continue;
    }

    if (inServices && /^[a-zA-Z0-9_-]+:\s*$/.test(rawLine)) {
      inServices = false;
      currentService = null;
      inDependsOn = false;
      continue;
    }

    if (!inServices) continue;

    const serviceMatch = /^  ([a-zA-Z0-9_.-]+):\s*$/.exec(rawLine);
    if (serviceMatch) {
      currentService = serviceMatch[1];
      inDependsOn = false;
      services.set(currentService, { dependsOn: [] });
      continue;
    }

    if (!currentService) continue;

    const imageMatch = /^    image:\s*(.+)$/.exec(rawLine);
    if (imageMatch) {
      services.get(currentService)!.image = imageMatch[1].trim();
      inDependsOn = false;
      continue;
    }

    if (/^    depends_on:\s*$/.test(rawLine)) {
      inDependsOn = true;
      continue;
    }

    if (inDependsOn) {
      const depMatch = /^      -\s*([a-zA-Z0-9_.-]+)\s*$/.exec(rawLine);
      if (depMatch) {
        services.get(currentService)!.dependsOn.push(depMatch[1]);
        continue;
      }
      if (!rawLine.startsWith("      ")) {
        inDependsOn = false;
      }
    }
  }

  if (services.size === 0) {
    warnings.push("No services found under `services:` in Docker Compose input.");
  }

  const nodes: CanvasNode[] = [];
  const edges: CanvasEdge[] = [];
  let edgeIdx = 0;

  for (const [name, meta] of services.entries()) {
    const img = (meta.image ?? "").toLowerCase();
    const isDb = /postgres|mysql|mongo|redis/.test(img) || /db|redis/.test(name);
    const shape: NodeShape = isDb ? "cylinder" : "rectangle";
    const size = SHAPE_DEFAULT_SIZES[shape];

    nodes.push({
      id: `compose-${name}`,
      type: "canvasNode",
      position: { x: 0, y: 0 },
      width: size.width,
      height: size.height,
      style: { width: size.width, height: size.height },
      data: {
        label: name,
        shape,
        color: DEFAULT_NODE_COLOR,
        textColor: DEFAULT_NODE_TEXT_COLOR,
        description: meta.image,
      },
    });

    for (const dep of meta.dependsOn) {
      if (services.has(dep)) {
        edgeIdx += 1;
        edges.push({
          id: `compose-edge-${edgeIdx}`,
          source: `compose-${name}`,
          target: `compose-${dep}`,
          type: "canvasEdge",
          data: {
            label: "depends_on",
            relationshipType: "dependency",
            direction: "forward",
            routing: "smoothstep",
          },
        });
      } else {
        warnings.push(
          `Service "${name}" depends on unknown service "${dep}".`
        );
      }
    }
  }

  return {
    nodes: computeAutoLayout(nodes, edges, { direction: "LR" }),
    edges,
    warnings,
    format: "docker-compose",
  };
}

export function importFromJsonArchitecture(source: string): ImportPreviewResult {
  const warnings: string[] = [];
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(source);
  } catch {
    return {
      nodes: [],
      edges: [],
      warnings: ["Invalid JSON document."],
      format: "json",
    };
  }

  const doc = parseAndMigrateCanvasDocument(parsedJson);
  if (!doc) {
    return {
      nodes: [],
      edges: [],
      warnings: ["JSON does not contain valid `nodes` and `edges` arrays."],
      format: "json",
    };
  }

  return {
    nodes: doc.nodes,
    edges: doc.edges,
    warnings,
    format: "json",
  };
}
