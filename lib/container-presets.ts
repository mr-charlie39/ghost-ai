import { getNodeBox } from "@/lib/canvas-operations";
import {
  DEFAULT_NODE_COLOR,
  DEFAULT_NODE_TEXT_COLOR,
  type CanvasNode,
  type ContainerPresetType,
  type EdgeLineStyle,
} from "@/types/canvas";

export interface ContainerPresetConfig {
  type: ContainerPresetType;
  label: string;
  badge: string;
  borderStyle: EdgeLineStyle;
  color: string;
  textColor: string;
  defaultSize: { width: number; height: number };
}

export const CONTAINER_PRESETS: Record<ContainerPresetType, ContainerPresetConfig> = {
  "system-boundary": {
    type: "system-boundary",
    label: "System Boundary",
    badge: "BOUNDARY",
    borderStyle: "dashed",
    color: "#1F1F1F",
    textColor: "#EDEDED",
    defaultSize: { width: 420, height: 280 },
  },
  vpc: {
    type: "vpc",
    label: "VPC",
    badge: "VPC",
    borderStyle: "dashed",
    color: "#10233D",
    textColor: "#52A8FF",
    defaultSize: { width: 480, height: 320 },
  },
  "public-subnet": {
    type: "public-subnet",
    label: "Public Subnet",
    badge: "PUBLIC SUBNET",
    borderStyle: "dashed",
    color: "#0F2E18",
    textColor: "#62C073",
    defaultSize: { width: 340, height: 220 },
  },
  "private-subnet": {
    type: "private-subnet",
    label: "Private Subnet",
    badge: "PRIVATE SUBNET",
    borderStyle: "solid",
    color: "#062822",
    textColor: "#0AC7B4",
    defaultSize: { width: 340, height: 220 },
  },
  "availability-zone": {
    type: "availability-zone",
    label: "Availability Zone",
    badge: "AZ",
    borderStyle: "dotted",
    color: "#1F1F1F",
    textColor: "#C0C0CC",
    defaultSize: { width: 440, height: 300 },
  },
  "kubernetes-cluster": {
    type: "kubernetes-cluster",
    label: "Kubernetes Cluster",
    badge: "K8S CLUSTER",
    borderStyle: "solid",
    color: "#10233D",
    textColor: "#52A8FF",
    defaultSize: { width: 460, height: 300 },
  },
  "kubernetes-namespace": {
    type: "kubernetes-namespace",
    label: "Kubernetes Namespace",
    badge: "NAMESPACE",
    borderStyle: "dashed",
    color: "#2E1938",
    textColor: "#BF7AF0",
    defaultSize: { width: 360, height: 240 },
  },
  "docker-network": {
    type: "docker-network",
    label: "Docker Network",
    badge: "DOCKER NET",
    borderStyle: "dashed",
    color: "#10233D",
    textColor: "#52A8FF",
    defaultSize: { width: 360, height: 220 },
  },
  "microservice-group": {
    type: "microservice-group",
    label: "Microservice Group",
    badge: "SERVICES",
    borderStyle: "solid",
    color: "#1F1F1F",
    textColor: "#EDEDED",
    defaultSize: { width: 380, height: 240 },
  },
  "security-zone": {
    type: "security-zone",
    label: "Security Zone",
    badge: "SEC ZONE",
    borderStyle: "dashed",
    color: "#3C1618",
    textColor: "#FF6166",
    defaultSize: { width: 380, height: 240 },
  },
  swimlane: {
    type: "swimlane",
    label: "Swimlane",
    badge: "LANE",
    borderStyle: "solid",
    color: "#18181C",
    textColor: "#EDEDED",
    defaultSize: { width: 640, height: 200 },
  },
  "architecture-frame": {
    type: "architecture-frame",
    label: "Architecture Frame",
    badge: "FRAME",
    borderStyle: "solid",
    color: "#111114",
    textColor: "#00C8D4",
    defaultSize: { width: 520, height: 360 },
  },
};

export function createContainerNode(
  presetType: ContainerPresetType,
  position: { x: number; y: number },
  customLabel?: string
): CanvasNode {
  const preset = CONTAINER_PRESETS[presetType];
  return {
    id: `container-${presetType}-${Date.now()}`,
    type: "containerNode",
    position,
    width: preset.defaultSize.width,
    height: preset.defaultSize.height,
    zIndex: -2,
    style: {
      width: preset.defaultSize.width,
      height: preset.defaultSize.height,
    },
    data: {
      label: customLabel ?? preset.label,
      shape: "group-container",
      color: preset.color ?? DEFAULT_NODE_COLOR,
      textColor: preset.textColor ?? DEFAULT_NODE_TEXT_COLOR,
      containerType: presetType,
      borderStyle: preset.borderStyle,
      isCollapsed: false,
    },
  };
}

export function groupNodesIntoContainer(
  selectedNodes: readonly CanvasNode[],
  presetType: ContainerPresetType = "system-boundary"
): { container: CanvasNode; updatedChildren: CanvasNode[] } | null {
  const candidates = selectedNodes.filter((n) => !n.parentId);
  if (candidates.length === 0) return null;

  const boxes = candidates.map((n) => ({ node: n, box: getNodeBox(n) }));
  const padX = 36;
  const padTop = 52;
  const padBottom = 32;

  const minX = Math.min(...boxes.map((b) => b.box.x)) - padX;
  const minY = Math.min(...boxes.map((b) => b.box.y)) - padTop;
  const maxRight = Math.max(...boxes.map((b) => b.box.right)) + padX;
  const maxBottom = Math.max(...boxes.map((b) => b.box.bottom)) + padBottom;

  const width = Math.max(240, Math.round(maxRight - minX));
  const height = Math.max(160, Math.round(maxBottom - minY));
  const preset = CONTAINER_PRESETS[presetType];

  const container: CanvasNode = {
    id: `container-${presetType}-${Date.now()}`,
    type: "containerNode",
    position: { x: Math.round(minX), y: Math.round(minY) },
    width,
    height,
    zIndex: -2,
    style: { width, height },
    data: {
      label: preset.label,
      shape: "group-container",
      color: preset.color,
      textColor: preset.textColor,
      containerType: presetType,
      borderStyle: preset.borderStyle,
      isCollapsed: false,
    },
  };

  const updatedChildren: CanvasNode[] = boxes.map(({ node, box }) => ({
    ...node,
    parentId: container.id,
    extent: "parent",
    selected: false,
    position: {
      x: Math.round(box.x - container.position.x),
      y: Math.round(box.y - container.position.y),
    },
  }));

  return { container, updatedChildren };
}

export function ungroupContainerNodes(
  containerId: string,
  allNodes: readonly CanvasNode[]
): { container: CanvasNode | undefined; releasedChildren: CanvasNode[] } {
  const container = allNodes.find((n) => n.id === containerId);
  if (!container) return { container: undefined, releasedChildren: [] };

  const releasedChildren = allNodes
    .filter((n) => n.parentId === containerId)
    .map((child) => ({
      ...child,
      parentId: undefined,
      extent: undefined,
      hidden: false,
      position: {
        x: Math.round(child.position.x + container.position.x),
        y: Math.round(child.position.y + container.position.y),
      },
    }));

  return { container, releasedChildren };
}

export function toggleContainerCollapseState(
  container: CanvasNode,
  allNodes: readonly CanvasNode[]
): {
  nextCollapsed: boolean;
  updatedContainer: CanvasNode;
  updatedChildren: CanvasNode[];
} {
  const nextCollapsed = !Boolean(container.data?.isCollapsed);
  const children = allNodes.filter((n) => n.parentId === container.id);

  const updatedChildren = children.map((child) => ({
    ...child,
    hidden: nextCollapsed,
  }));

  const updatedContainer: CanvasNode = {
    ...container,
    height: nextCollapsed ? 52 : container.height ?? 240,
    style: {
      ...container.style,
      height: nextCollapsed ? 52 : container.height ?? 240,
    },
    data: {
      ...container.data,
      isCollapsed: nextCollapsed,
      collapsedChildrenState: nextCollapsed
        ? children.map((c) => ({ id: c.id, position: c.position }))
        : container.data?.collapsedChildrenState,
    },
  };

  return { nextCollapsed, updatedContainer, updatedChildren };
}
