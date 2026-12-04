import type { Node, Edge } from "@xyflow/react";

export const CANVAS_SCHEMA_VERSION = 2 as const;

/**
 * 6 legacy + 14 extended node shapes (20 total).
 * All 6 legacy shapes are preserved with identical IDs and default sizes.
 */
export type NodeShape =
  | "rectangle"
  | "diamond"
  | "circle"
  | "pill"
  | "cylinder"
  | "hexagon"
  | "parallelogram"
  | "trapezoid"
  | "triangle"
  | "shield"
  | "cloud"
  | "document"
  | "folder"
  | "actor"
  | "subroutine"
  | "database-stack"
  | "ring"
  | "server-rack"
  | "kubernetes-pod"
  | "group-container";

export const LEGACY_NODE_SHAPES = [
  "rectangle",
  "diamond",
  "circle",
  "pill",
  "cylinder",
  "hexagon",
] as const;

export const NODE_SHAPES: readonly NodeShape[] = [
  "rectangle",
  "diamond",
  "circle",
  "pill",
  "cylinder",
  "hexagon",
  "parallelogram",
  "trapezoid",
  "triangle",
  "shield",
  "cloud",
  "document",
  "folder",
  "actor",
  "subroutine",
  "database-stack",
  "ring",
  "server-rack",
  "kubernetes-pod",
  "group-container",
] as const;

export interface ShapeSize {
  width: number;
  height: number;
}

export const SHAPE_DEFAULT_SIZES: Record<NodeShape, ShapeSize> = {
  rectangle: { width: 160, height: 80 },
  diamond: { width: 150, height: 150 },
  circle: { width: 100, height: 100 },
  pill: { width: 160, height: 64 },
  cylinder: { width: 120, height: 140 },
  hexagon: { width: 140, height: 120 },
  parallelogram: { width: 170, height: 80 },
  trapezoid: { width: 160, height: 80 },
  triangle: { width: 130, height: 120 },
  shield: { width: 130, height: 140 },
  cloud: { width: 180, height: 110 },
  document: { width: 150, height: 110 },
  folder: { width: 160, height: 110 },
  actor: { width: 100, height: 130 },
  subroutine: { width: 170, height: 84 },
  "database-stack": { width: 130, height: 150 },
  ring: { width: 120, height: 120 },
  "server-rack": { width: 130, height: 150 },
  "kubernetes-pod": { width: 150, height: 130 },
  "group-container": { width: 320, height: 220 },
};

export const SHAPE_DRAG_DATA_KEY = "application/x-ghost-shape";
export const COMPONENT_DRAG_DATA_KEY = "application/x-ghost-component";

export interface ShapeDragPayload {
  shape: NodeShape;
  width: number;
  height: number;
  offsetX?: number;
  offsetY?: number;
  componentId?: string;
  label?: string;
  color?: string;
  textColor?: string;
  metadata?: Record<string, unknown>;
}

/**
 * 8 defined node color pairs tuned for dark canvas readability
 */
export interface NodeColorConfig {
  fill: string;
  text: string;
  character: string;
}

export const NODE_COLORS: readonly NodeColorConfig[] = [
  { fill: "#1F1F1F", text: "#EDEDED", character: "Neutral dark" },
  { fill: "#10233D", text: "#52A8FF", character: "Blue" },
  { fill: "#2E1938", text: "#BF7AF0", character: "Purple" },
  { fill: "#331B00", text: "#FF990A", character: "Orange" },
  { fill: "#3C1618", text: "#FF6166", character: "Red" },
  { fill: "#3A1726", text: "#F75F8F", character: "Pink" },
  { fill: "#0F2E18", text: "#62C073", character: "Green" },
  { fill: "#062822", text: "#0AC7B4", character: "Teal" },
] as const;

export const DEFAULT_NODE_COLOR = "#1F1F1F";
export const DEFAULT_NODE_TEXT_COLOR = "#EDEDED";
export const DEFAULT_EDGE_COLOR = "#06090C";

export type EdgeLineStyle = "solid" | "dashed" | "dotted";
export type EdgeRelationshipType =
  | "synchronous"
  | "asynchronous"
  | "dependency"
  | "event"
  | "replication";
export type EdgeDirection = "forward" | "backward" | "bidirectional" | "none";
export type EdgeConnectorRouting =
  | "smoothstep"
  | "straight"
  | "orthogonal"
  | "curved";

export type ContainerPresetType =
  | "system-boundary"
  | "vpc"
  | "public-subnet"
  | "private-subnet"
  | "availability-zone"
  | "kubernetes-cluster"
  | "kubernetes-namespace"
  | "docker-network"
  | "microservice-group"
  | "security-zone"
  | "swimlane"
  | "architecture-frame";

export interface CollapsedChildSnapshot {
  id: string;
  position: { x: number; y: number };
}

/**
 * Node data payload supporting label, color, shape, semantic component, containers, and layers
 */
export interface CanvasNodeData extends Record<string, unknown> {
  label: string;
  color?: string;
  textColor?: string;
  shape?: NodeShape;
  componentId?: string;
  entityId?: string;
  description?: string;
  layerId?: string;
  locked?: boolean;
  containerType?: ContainerPresetType;
  isCollapsed?: boolean;
  collapsedChildrenState?: CollapsedChildSnapshot[];
  borderStyle?: EdgeLineStyle;
  swimlaneOrientation?: "horizontal" | "vertical";
  annotationKind?:
    | "sticky-note"
    | "text-label"
    | "section-header"
    | "warning-callout";
  metadata?: Record<string, unknown>;
}

/**
 * Edge data payload with backward-compatible optional advanced connection properties
 */
export interface CanvasEdgeData extends Record<string, unknown> {
  label?: string;
  lineStyle?: EdgeLineStyle;
  relationshipType?: EdgeRelationshipType;
  direction?: EdgeDirection;
  routing?: EdgeConnectorRouting;
  strokeWidth?: number;
  strokeColor?: string;
  animated?: boolean;
  protocol?: string;
  dataFormat?: string;
  communicationMode?: string;
  waypoints?: Array<{ x: number; y: number }>;
  layerId?: string;
  description?: string;
}

export interface CanvasLayer {
  id: string;
  name: string;
  visible: boolean;
  locked: boolean;
  order: number;
}

export interface CanvasDiagramMetadata {
  title?: string;
  description?: string;
  versionLabel?: string;
  author?: string;
}

export type ArchitectureViewKind =
  | "system-architecture"
  | "c4-context"
  | "c4-container"
  | "c4-component"
  | "deployment"
  | "network-topology"
  | "data-flow"
  | "uml-component"
  | "uml-deployment"
  | "sequence"
  | "event-flow"
  | "cicd-pipeline";

export interface ArchitectureViewState {
  id: string;
  name: string;
  kind: ArchitectureViewKind;
  nodes: CanvasNode[];
  edges: CanvasEdge[];
}

export interface CanvasDocument {
  schemaVersion: typeof CANVAS_SCHEMA_VERSION;
  nodes: CanvasNode[];
  edges: CanvasEdge[];
  layers?: CanvasLayer[];
  views?: ArchitectureViewState[];
  activeViewId?: string;
  metadata?: CanvasDiagramMetadata;
}

/**
 * Custom node type definition
 */
export type CanvasNode = Node<CanvasNodeData, "canvasNode" | "containerNode">;
export type canvasNode = CanvasNode;

/**
 * Custom edge type definition
 */
export type CanvasEdge = Edge<CanvasEdgeData, "canvasEdge">;
export type canvasEdge = CanvasEdge;
