import {
  CANVAS_SCHEMA_VERSION,
  DEFAULT_NODE_COLOR,
  DEFAULT_NODE_TEXT_COLOR,
  NODE_SHAPES,
  SHAPE_DEFAULT_SIZES,
  type CanvasDocument,
  type CanvasEdge,
  type CanvasEdgeData,
  type CanvasLayer,
  type CanvasNode,
  type CanvasNodeData,
  type EdgeConnectorRouting,
  type EdgeDirection,
  type EdgeLineStyle,
  type EdgeRelationshipType,
  type NodeShape,
} from "@/types/canvas";

const VALID_SHAPES = new Set<string>(NODE_SHAPES);
const VALID_LINE_STYLES = new Set<EdgeLineStyle>(["solid", "dashed", "dotted"]);
const VALID_RELATIONSHIPS = new Set<EdgeRelationshipType>([
  "synchronous",
  "asynchronous",
  "dependency",
  "event",
  "replication",
]);
const VALID_DIRECTIONS = new Set<EdgeDirection>([
  "forward",
  "backward",
  "bidirectional",
  "none",
]);
const VALID_ROUTING = new Set<EdgeConnectorRouting>([
  "smoothstep",
  "straight",
  "orthogonal",
  "curved",
]);

export const DEFAULT_LAYER: CanvasLayer = {
  id: "default",
  name: "Architecture",
  visible: true,
  locked: false,
  order: 0,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function normalizeNodeShape(rawShape: unknown): NodeShape {
  if (typeof rawShape === "string" && VALID_SHAPES.has(rawShape)) {
    return rawShape as NodeShape;
  }
  return "rectangle";
}

export function normalizeCanvasNode(raw: unknown, fallbackIndex = 0): CanvasNode | null {
  if (!isRecord(raw)) return null;

  const id =
    typeof raw.id === "string" && raw.id.trim()
      ? raw.id
      : `legacy-node-${fallbackIndex + 1}`;

  const rawPos = isRecord(raw.position) ? raw.position : {};
  const x = typeof rawPos.x === "number" && Number.isFinite(rawPos.x) ? rawPos.x : 0;
  const y = typeof rawPos.y === "number" && Number.isFinite(rawPos.y) ? rawPos.y : 0;

  const rawData = isRecord(raw.data) ? raw.data : {};
  const shape = normalizeNodeShape(rawData.shape);
  const defaultSize = SHAPE_DEFAULT_SIZES[shape];

  const width =
    typeof raw.width === "number" && Number.isFinite(raw.width) && raw.width > 0
      ? raw.width
      : defaultSize.width;
  const height =
    typeof raw.height === "number" && Number.isFinite(raw.height) && raw.height > 0
      ? raw.height
      : defaultSize.height;

  const data: CanvasNodeData = {
    ...rawData,
    label: typeof rawData.label === "string" ? rawData.label : "",
    shape,
    color:
      typeof rawData.color === "string" && rawData.color.trim()
        ? rawData.color
        : DEFAULT_NODE_COLOR,
    textColor:
      typeof rawData.textColor === "string" && rawData.textColor.trim()
        ? rawData.textColor
        : DEFAULT_NODE_TEXT_COLOR,
  };

  const nodeType =
    raw.type === "containerNode" ? "containerNode" : "canvasNode";

  const normalized: CanvasNode = {
    ...(raw as Partial<CanvasNode>),
    id,
    type: nodeType,
    position: { x, y },
    width,
    height,
    data,
  };

  if (typeof data.locked === "boolean") {
    normalized.draggable = !data.locked;
  }

  return normalized;
}

export function normalizeCanvasEdge(raw: unknown, fallbackIndex = 0): CanvasEdge | null {
  if (!isRecord(raw)) return null;

  const source = typeof raw.source === "string" ? raw.source.trim() : "";
  const target = typeof raw.target === "string" ? raw.target.trim() : "";
  if (!source || !target) return null;

  const id =
    typeof raw.id === "string" && raw.id.trim()
      ? raw.id
      : `legacy-edge-${fallbackIndex + 1}`;

  const rawData = isRecord(raw.data) ? raw.data : {};
  const lineStyle: EdgeLineStyle =
    typeof rawData.lineStyle === "string" &&
    VALID_LINE_STYLES.has(rawData.lineStyle as EdgeLineStyle)
      ? (rawData.lineStyle as EdgeLineStyle)
      : "solid";
  const relationshipType: EdgeRelationshipType =
    typeof rawData.relationshipType === "string" &&
    VALID_RELATIONSHIPS.has(rawData.relationshipType as EdgeRelationshipType)
      ? (rawData.relationshipType as EdgeRelationshipType)
      : "synchronous";
  const direction: EdgeDirection =
    typeof rawData.direction === "string" &&
    VALID_DIRECTIONS.has(rawData.direction as EdgeDirection)
      ? (rawData.direction as EdgeDirection)
      : "forward";
  const routing: EdgeConnectorRouting =
    typeof rawData.routing === "string" &&
    VALID_ROUTING.has(rawData.routing as EdgeConnectorRouting)
      ? (rawData.routing as EdgeConnectorRouting)
      : "smoothstep";

  const data: CanvasEdgeData = {
    ...rawData,
    label: typeof rawData.label === "string" ? rawData.label : undefined,
    lineStyle,
    relationshipType,
    direction,
    routing,
    strokeWidth:
      typeof rawData.strokeWidth === "number" &&
      Number.isFinite(rawData.strokeWidth) &&
      rawData.strokeWidth > 0
        ? rawData.strokeWidth
        : 1.5,
    strokeColor:
      typeof rawData.strokeColor === "string" && rawData.strokeColor.trim()
        ? rawData.strokeColor
        : "var(--text-secondary)",
    animated: Boolean(rawData.animated ?? raw.animated),
  };

  return {
    ...(raw as Partial<CanvasEdge>),
    id,
    type: "canvasEdge",
    source,
    target,
    data,
  };
}

/**
 * Parses and migrates a raw canvas snapshot (v1 `{ nodes, edges }` or v2 `CanvasDocument`)
 * into a normalized `schemaVersion: 2` `CanvasDocument`, preserving unknown optional fields
 * and legacy IDs. Returns null if the top-level structure is invalid.
 */
export function parseAndMigrateCanvasDocument(raw: unknown): CanvasDocument | null {
  if (!isRecord(raw)) return null;
  if (!Array.isArray(raw.nodes) || !Array.isArray(raw.edges)) {
    return null;
  }

  const nodes: CanvasNode[] = [];
  raw.nodes.forEach((node, idx) => {
    const normalized = normalizeCanvasNode(node, idx);
    if (normalized) nodes.push(normalized);
  });

  const edges: CanvasEdge[] = [];
  raw.edges.forEach((edge, idx) => {
    const normalized = normalizeCanvasEdge(edge, idx);
    if (normalized) edges.push(normalized);
  });

  const layers: CanvasLayer[] | undefined = Array.isArray(raw.layers)
    ? raw.layers
        .filter((l): l is Record<string, unknown> => isRecord(l))
        .map((l, idx) => ({
          id: typeof l.id === "string" && l.id.trim() ? l.id : `layer-${idx}`,
          name:
            typeof l.name === "string" && l.name.trim()
              ? l.name
              : `Layer ${idx + 1}`,
          visible: typeof l.visible === "boolean" ? l.visible : true,
          locked: typeof l.locked === "boolean" ? l.locked : false,
          order: typeof l.order === "number" ? l.order : idx,
        }))
    : undefined;

  return {
    schemaVersion: CANVAS_SCHEMA_VERSION,
    nodes,
    edges,
    ...(layers && layers.length > 0 ? { layers } : {}),
    ...(Array.isArray(raw.views)
      ? { views: raw.views as CanvasDocument["views"] }
      : {}),
    ...(typeof raw.activeViewId === "string"
      ? { activeViewId: raw.activeViewId }
      : {}),
    ...(isRecord(raw.metadata)
      ? { metadata: raw.metadata as CanvasDocument["metadata"] }
      : {}),
  };
}

/**
 * Losslessly upgrades a raw canvas document (v1 or v2) to `schemaVersion: 2`.
 * Falls back to an empty `CanvasDocument` if input is nullish or malformed.
 */
export function migrateCanvasDocument(raw: unknown): CanvasDocument {
  return (
    parseAndMigrateCanvasDocument(raw) ?? {
      schemaVersion: CANVAS_SCHEMA_VERSION,
      nodes: [],
      edges: [],
    }
  );
}
