"use client";

import * as React from "react";
import {
  ReactFlow,
  Background,
  BackgroundVariant,
  ConnectionMode,
  MarkerType,
  MiniMap,
  ReactFlowProvider,
  SelectionMode,
  useEdges,
  useNodes,
  useReactFlow,
  type Connection,
  type DefaultEdgeOptions,
  type EdgeTypes,
  type NodeTypes,
  type OnNodeDrag,
} from "@xyflow/react";
import {
  useCanRedo,
  useCanUndo,
  useMyPresence,
  useRedo,
  useRoom,
  useUndo,
} from "@liveblocks/react";
import { useLiveblocksFlow } from "@liveblocks/react-flow";
import {
  DEFAULT_NODE_COLOR,
  DEFAULT_NODE_TEXT_COLOR,
  NODE_SHAPES,
  SHAPE_DEFAULT_SIZES,
  SHAPE_DRAG_DATA_KEY,
  type CanvasNode,
  type CanvasEdge,
  type NodeShape,
  type ShapeDragPayload,
} from "@/types/canvas";
import type { CatalogComponent } from "@/lib/component-catalog";
import { AlignmentGuides } from "@/components/canvas/alignment-guides";
import { ArchitectureIntelDrawer } from "@/components/canvas/architecture-intel-drawer";
import { AutomaticLegend } from "@/components/canvas/automatic-legend";
import {
  CanvasControls,
  type GridSpacing,
} from "@/components/canvas/canvas-controls";
import { CanvasEdgeComponent } from "@/components/canvas/canvas-edge";
import { CanvasNodeComponent } from "@/components/canvas/canvas-node";
import { CanvasRulers } from "@/components/canvas/canvas-rulers";
import { CommandPalette, type PaletteCommand } from "@/components/canvas/command-palette";
import { ComponentCatalogDrawer } from "@/components/canvas/component-catalog-drawer";
import { ContainerNodeComponent } from "@/components/canvas/container-node";
import { LayersPanel } from "@/components/canvas/layers-panel";
import { ViewSelector } from "@/components/canvas/view-selector";
import { LiveCursors } from "@/components/canvas/live-cursors";
import { PresenceAvatars } from "@/components/canvas/presence-avatars";
import { SelectionToolbar } from "@/components/canvas/selection-toolbar";
import { ShapePanel } from "@/components/canvas/shape-panel";
import { ShapeVisual } from "@/components/canvas/shape-visual";
import {
  alignNodes,
  computeAlignmentGuides,
  computeZOrderUpdates,
  distributeNodes,
  duplicateNodesAndEdges,
  type AlignMode,
  type DistributeAxis,
} from "@/lib/canvas-operations";
import {
  groupNodesIntoContainer,
  ungroupContainerNodes,
} from "@/lib/container-presets";
import { DEFAULT_LAYER } from "@/lib/canvas-migration";
import type { ArchitectureViewKind, CanvasLayer } from "@/types/canvas";
import { useCanvasSave } from "@/components/editor/canvas-save-context";
import { useTemplateImport } from "@/components/editor/template-import-context";
import { useWorkspaceBridge } from "@/components/editor/workspace-bridge-context";
import { useCanvasAutosave } from "@/hooks/use-canvas-autosave";
import { useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts";
import { computeAutoLayout, type LayoutDirection } from "@/lib/canvas-layout";

const nodeTypes = {
  canvasNode: CanvasNodeComponent,
  containerNode: ContainerNodeComponent,
} satisfies NodeTypes;

const edgeTypes = {
  canvasEdge: CanvasEdgeComponent,
} satisfies EdgeTypes;

const defaultEdgeOptions: DefaultEdgeOptions = {
  type: "canvasEdge",
  style: {
    stroke: "var(--text-secondary)",
    strokeWidth: 1.5,
    strokeLinecap: "round",
  },
  markerEnd: {
    type: MarkerType.ArrowClosed,
    color: "var(--text-secondary)",
    width: 16,
    height: 16,
  },
};

let nodeIdCounter = 0;

function generateNodeId(shape: NodeShape): string {
  nodeIdCounter += 1;
  return `${shape}-${Date.now()}-${nodeIdCounter}`;
}

function parseShapeDragPayload(raw: string): ShapeDragPayload | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return null;
    const candidate = parsed as Record<string, unknown>;
    if (
      typeof candidate.shape !== "string" ||
      !NODE_SHAPES.includes(candidate.shape as NodeShape)
    ) {
      return null;
    }
    if (
      typeof candidate.width !== "number" ||
      typeof candidate.height !== "number" ||
      !Number.isFinite(candidate.width) ||
      !Number.isFinite(candidate.height) ||
      candidate.width <= 0 ||
      candidate.height <= 0
    ) {
      return null;
    }
    return {
      shape: candidate.shape as NodeShape,
      width: candidate.width,
      height: candidate.height,
      offsetX:
        typeof candidate.offsetX === "number" && Number.isFinite(candidate.offsetX)
          ? candidate.offsetX
          : 0,
      offsetY:
        typeof candidate.offsetY === "number" && Number.isFinite(candidate.offsetY)
          ? candidate.offsetY
          : 0,
      componentId:
        typeof candidate.componentId === "string"
          ? candidate.componentId
          : undefined,
      label: typeof candidate.label === "string" ? candidate.label : undefined,
      color: typeof candidate.color === "string" ? candidate.color : undefined,
      textColor:
        typeof candidate.textColor === "string"
          ? candidate.textColor
          : undefined,
    };
  } catch {
    return null;
  }
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tagName = target.tagName;
  if (tagName === "INPUT" || tagName === "TEXTAREA" || tagName === "SELECT") {
    return true;
  }
  return target.isContentEditable;
}

interface DragPreviewState {
  shape: NodeShape;
  x: number;
  y: number;
}

export interface CanvasViewProps {
  projectId: string;
  hasSavedCanvas?: boolean;
  canEdit?: boolean;
}

function CanvasFlowInner({
  projectId,
  hasSavedCanvas = false,
  canEdit = true,
}: CanvasViewProps) {
  const canvasWrapperRef = React.useRef<HTMLDivElement | null>(null);
  const reactFlow = useReactFlow<CanvasNode, CanvasEdge>();
  const { screenToFlowPosition } = reactFlow;
  const flowNodes = useNodes<CanvasNode>();
  const flowEdges = useEdges<CanvasEdge>();
  const room = useRoom();
  const canvasSave = useCanvasSave();
  const templateImport = useTemplateImport();
  const workspaceBridge = useWorkspaceBridge();
  const lastHandledImportIdRef = React.useRef<number | null>(null);
  const hasCheckedInitialLoadRef = React.useRef(false);
  const [isInitialLoadComplete, setIsInitialLoadComplete] = React.useState(
    () => !hasSavedCanvas
  );
  const undo = useUndo();
  const redo = useRedo();
  const canUndo = useCanUndo();
  const canRedo = useCanRedo();
  const [, updateMyPresence] = useMyPresence();

  const [showGrid, setShowGrid] = React.useState(true);
  const [gridSpacing, setGridSpacing] = React.useState<GridSpacing>(24);
  const [snapToGrid, setSnapToGrid] = React.useState(false);
  const [showMinimap, setShowMinimap] = React.useState(false);
  const [showRulers, setShowRulers] = React.useState(false);
  const [showLayers, setShowLayers] = React.useState(false);
  const [showLegend, setShowLegend] = React.useState(false);
  const [showCatalog, setShowCatalog] = React.useState(false);
  const [showIntel, setShowIntel] = React.useState(false);
  const [showPalette, setShowPalette] = React.useState(false);
  const [activeView, setActiveView] =
    React.useState<ArchitectureViewKind>("system-architecture");
  const [layers, setLayers] = React.useState<CanvasLayer[]>([DEFAULT_LAYER]);
  const [guides, setGuides] = React.useState<{ xLines: number[]; yLines: number[] }>({
    xLines: [],
    yLines: [],
  });
  const clipboardRef = React.useRef<{
    nodes: CanvasNode[];
    edges: CanvasEdge[];
  }>({ nodes: [], edges: [] });

  const [dragPreview, setDragPreview] = React.useState<DragPreviewState | null>(null);
  const {
    nodes,
    edges,
    onNodesChange,
    onEdgesChange,
    onDelete,
  } = useLiveblocksFlow<CanvasNode, CanvasEdge>({
    suspense: true,
    nodes: {
      initial: [],
    },
    edges: {
      initial: [],
    },
  });

  const nodesRef = React.useRef(nodes);
  const edgesRef = React.useRef(edges);
  React.useEffect(() => {
    nodesRef.current = nodes;
    edgesRef.current = edges;
  }, [nodes, edges]);

  const selectedNodes = React.useMemo(
    () => flowNodes.filter((n) => n.selected),
    [flowNodes]
  );

  const handleCopy = React.useCallback(() => {
    const selected = flowNodes.filter((n) => n.selected);
    if (selected.length === 0) return;
    const selectedIds = new Set(selected.map((n) => n.id));
    const internalEdges = edgesRef.current.filter(
      (e) => selectedIds.has(e.source) && selectedIds.has(e.target)
    );
    clipboardRef.current = { nodes: selected, edges: internalEdges };
  }, [flowNodes]);

  const applyDuplicated = React.useCallback(
    (sourceNodes: CanvasNode[], sourceEdges: CanvasEdge[]) => {
      if (!canEdit || sourceNodes.length === 0) return;
      const { newNodes, newEdges } = duplicateNodesAndEdges(
        sourceNodes,
        sourceEdges,
        true
      );
      room.batch(() => {
        onNodesChange([
          ...nodesRef.current.map((n) => ({
            type: "select" as const,
            id: n.id,
            selected: false,
          })),
          ...newNodes.map((item) => ({ type: "add" as const, item })),
        ]);
        if (newEdges.length > 0) {
          onEdgesChange(newEdges.map((item) => ({ type: "add" as const, item })));
        }
      });
    },
    [canEdit, onEdgesChange, onNodesChange, room]
  );

  const handlePaste = React.useCallback(() => {
    const { nodes: clipNodes, edges: clipEdges } = clipboardRef.current;
    applyDuplicated(clipNodes, clipEdges);
  }, [applyDuplicated]);

  const handleDuplicate = React.useCallback(() => {
    const selected = flowNodes.filter((n) => n.selected);
    applyDuplicated(selected, edgesRef.current);
  }, [applyDuplicated, flowNodes]);

  const handleSelectAll = React.useCallback(() => {
    onNodesChange(
      nodesRef.current.map((n) => ({
        type: "select",
        id: n.id,
        selected: true,
      }))
    );
  }, [onNodesChange]);

  const handleToggleLock = React.useCallback(() => {
    if (!canEdit || selectedNodes.length === 0) return;
    const shouldUnlock = selectedNodes.some((n) => Boolean(n.data?.locked));
    const nextLocked = !shouldUnlock;
    room.batch(() => {
      for (const node of selectedNodes) {
        reactFlow.updateNode(node.id, {
          draggable: !nextLocked,
          data: { ...node.data, locked: nextLocked },
        });
      }
    });
  }, [canEdit, reactFlow, room, selectedNodes]);

  const handleZOrder = React.useCallback(
    (direction: "forward" | "backward") => {
      if (!canEdit || selectedNodes.length === 0) return;
      const updates = computeZOrderUpdates(
        nodesRef.current,
        new Set(selectedNodes.map((n) => n.id)),
        direction
      );
      room.batch(() => {
        for (const u of updates) {
          reactFlow.updateNode(u.id, { zIndex: u.zIndex });
        }
      });
    },
    [canEdit, reactFlow, room, selectedNodes]
  );

  const handleAlign = React.useCallback(
    (mode: AlignMode) => {
      if (!canEdit || selectedNodes.length < 2) return;
      const updates = alignNodes(selectedNodes, mode);
      room.batch(() => {
        onNodesChange(
          updates.map((u) => ({
            type: "position",
            id: u.id,
            position: u.position,
          }))
        );
      });
    },
    [canEdit, onNodesChange, room, selectedNodes]
  );

  const handleDistribute = React.useCallback(
    (axis: DistributeAxis) => {
      if (!canEdit || selectedNodes.length < 3) return;
      const updates = distributeNodes(selectedNodes, axis);
      room.batch(() => {
        onNodesChange(
          updates.map((u) => ({
            type: "position",
            id: u.id,
            position: u.position,
          }))
        );
      });
    },
    [canEdit, onNodesChange, room, selectedNodes]
  );

  useKeyboardShortcuts({
    reactFlow,
    onUndo: undo,
    onRedo: redo,
    onCopy: handleCopy,
    onPaste: handlePaste,
    onDuplicate: handleDuplicate,
    onSelectAll: handleSelectAll,
  });

  const handleNodeDrag = React.useCallback<OnNodeDrag<CanvasNode>>(
    (_event, draggedNode) => {
      const result = computeAlignmentGuides(draggedNode, nodesRef.current, 6);
      setGuides({ xLines: result.xLines, yLines: result.yLines });
    },
    []
  );

  const handleNodeDragStop = React.useCallback(() => {
    setGuides({ xLines: [], yLines: [] });
  }, []);

  const handleGroupSelected = React.useCallback(() => {
    if (!canEdit || selectedNodes.length === 0) return;
    const grouped = groupNodesIntoContainer(selectedNodes, "system-boundary");
    if (!grouped) return;
    room.batch(() => {
      onNodesChange([{ type: "add", item: grouped.container }]);
      for (const child of grouped.updatedChildren) {
        reactFlow.updateNode(child.id, {
          parentId: child.parentId,
          extent: child.extent,
          position: child.position,
          selected: false,
        });
      }
    });
  }, [canEdit, onNodesChange, reactFlow, room, selectedNodes]);

  const handleUngroupSelected = React.useCallback(() => {
    if (!canEdit) return;
    const container = selectedNodes.find((n) => n.type === "containerNode");
    if (!container) return;
    const { releasedChildren } = ungroupContainerNodes(
      container.id,
      nodesRef.current
    );
    room.batch(() => {
      for (const child of releasedChildren) {
        reactFlow.updateNode(child.id, {
          parentId: undefined,
          extent: undefined,
          hidden: false,
          position: child.position,
        });
      }
      onDelete({ nodes: [container], edges: [] });
    });
  }, [canEdit, onDelete, reactFlow, room, selectedNodes]);

  const handleCreateLayer = React.useCallback((name: string) => {
    setLayers((prev) => [
      ...prev,
      {
        id: `layer-${Date.now()}`,
        name,
        visible: true,
        locked: false,
        order: prev.length,
      },
    ]);
  }, []);

  const handleToggleLayerVisibility = React.useCallback(
    (layerId: string) => {
      setLayers((prev) =>
        prev.map((l) => {
          if (l.id !== layerId) return l;
          const nextVisible = !l.visible;
          for (const node of nodesRef.current) {
            if ((node.data?.layerId ?? "default") === layerId) {
              reactFlow.updateNode(node.id, { hidden: !nextVisible });
            }
          }
          return { ...l, visible: nextVisible };
        })
      );
    },
    [reactFlow]
  );

  const handleToggleLayerLock = React.useCallback(
    (layerId: string) => {
      setLayers((prev) =>
        prev.map((l) => {
          if (l.id !== layerId) return l;
          const nextLocked = !l.locked;
          for (const node of nodesRef.current) {
            if ((node.data?.layerId ?? "default") === layerId) {
              reactFlow.updateNode(node.id, {
                draggable: !nextLocked,
                data: { ...node.data, locked: nextLocked },
              });
            }
          }
          return { ...l, locked: nextLocked };
        })
      );
    },
    [reactFlow]
  );

  const handleDeleteLayer = React.useCallback((layerId: string) => {
    if (layerId === "default") return;
    setLayers((prev) => prev.filter((l) => l.id !== layerId));
  }, []);

  const handleSelectLayerNodes = React.useCallback(
    (layerId: string) => {
      onNodesChange(
        nodesRef.current.map((n) => ({
          type: "select",
          id: n.id,
          selected: (n.data?.layerId ?? "default") === layerId,
        }))
      );
    },
    [onNodesChange]
  );

  const applyAutoLayout = React.useCallback(
    (direction: LayoutDirection) => {
      if (!canEdit || nodesRef.current.length === 0) return;
      const layouted = computeAutoLayout(nodesRef.current, edgesRef.current, {
        direction,
      });
      room.batch(() => {
        onNodesChange(
          layouted.map((node) => ({
            type: "position",
            id: node.id,
            position: node.position,
          }))
        );
      });
      requestAnimationFrame(() => {
        void reactFlow.fitView({ padding: 0.2, duration: 300 });
      });
    },
    [canEdit, onNodesChange, reactFlow, room]
  );

  const restoreCanvas = React.useCallback(
    (nextNodes: CanvasNode[], nextEdges: CanvasEdge[]) => {
      if (!canEdit) return;
      room.batch(() => {
        if (nodesRef.current.length > 0 || edgesRef.current.length > 0) {
          onDelete({
            nodes: nodesRef.current,
            edges: edgesRef.current,
          });
        }
        if (nextNodes.length > 0) {
          onNodesChange(
            nextNodes.map((node) => ({
              type: "add",
              item: node,
            }))
          );
        }
        if (nextEdges.length > 0) {
          onEdgesChange(
            nextEdges.map((edge) => ({
              type: "add",
              item: edge,
            }))
          );
        }
      });
      requestAnimationFrame(() => {
        void reactFlow.fitView({ padding: 0.2, duration: 300 });
      });
    },
    [canEdit, onDelete, onEdgesChange, onNodesChange, reactFlow, room]
  );

  const focusNode = React.useCallback(
    (nodeId: string) => {
      const target = nodesRef.current.find((n) => n.id === nodeId);
      if (!target) return;
      const width = target.width ?? 160;
      const height = target.height ?? 72;
      void reactFlow.setCenter(
        target.position.x + width / 2,
        target.position.y + height / 2,
        { zoom: 1.15, duration: 350 }
      );
      onNodesChange(
        nodesRef.current.map((n) => ({
          type: "select",
          id: n.id,
          selected: n.id === nodeId,
        }))
      );
    },
    [onNodesChange, reactFlow]
  );

  React.useEffect(() => {
    workspaceBridge?.registerCanvasHandlers({
      getSnapshot: () => ({
        nodes: nodesRef.current,
        edges: edgesRef.current,
      }),
      focusNode,
      restoreCanvas,
      applyAutoLayout,
    });
  }, [applyAutoLayout, focusNode, restoreCanvas, workspaceBridge]);

  React.useEffect(() => {
    const selected = flowNodes.find((n) => n.selected);
    workspaceBridge?.setSelectedNode(
      selected ? selected.id : null,
      selected ? selected.data?.label || selected.id : null
    );
  }, [flowNodes, workspaceBridge]);

  // Load saved canvas from Vercel Blob only when the Liveblocks room is empty
  const isRoomEmpty = nodes.length === 0 && edges.length === 0;
  const effectiveIsLoaded = isInitialLoadComplete || !isRoomEmpty;

  React.useEffect(() => {
    if (hasCheckedInitialLoadRef.current) return;
    hasCheckedInitialLoadRef.current = true;

    if (!isRoomEmpty || !hasSavedCanvas) {
      return;
    }

    let isCancelled = false;

    const loadSavedCanvas = async () => {
      try {
        const response = await fetch(`/api/projects/${projectId}/canvas`, {
          cache: "no-store",
        });
        if (!response.ok) {
          throw new Error(`Failed to load saved canvas (${response.status})`);
        }
        const data = (await response.json()) as {
          nodes?: CanvasNode[];
          edges?: CanvasEdge[];
          hasSavedCanvas?: boolean;
        };

        if (
          isCancelled ||
          !data.hasSavedCanvas ||
          nodesRef.current.length > 0 ||
          edgesRef.current.length > 0
        ) {
          return;
        }

        const savedNodes = Array.isArray(data.nodes) ? data.nodes : [];
        const savedEdges = Array.isArray(data.edges) ? data.edges : [];

        if (savedNodes.length > 0 || savedEdges.length > 0) {
          room.batch(() => {
            if (savedNodes.length > 0) {
              onNodesChange(
                savedNodes.map((node) => ({
                  type: "add",
                  item: node,
                }))
              );
            }
            if (savedEdges.length > 0) {
              onEdgesChange(
                savedEdges.map((edge) => ({
                  type: "add",
                  item: edge,
                }))
              );
            }
          });

          requestAnimationFrame(() => {
            void reactFlow.fitView({ padding: 0.15, duration: 250 });
          });
        }
      } catch (error) {
        console.error("Error loading saved canvas:", error);
      } finally {
        if (!isCancelled) {
          setIsInitialLoadComplete(true);
        }
      }
    };

    void loadSavedCanvas();

    return () => {
      isCancelled = true;
    };
  }, [
    projectId,
    hasSavedCanvas,
    isRoomEmpty,
    room,
    onNodesChange,
    onEdgesChange,
    reactFlow,
  ]);

  const setSaveStatus = canvasSave?.setSaveStatus;
  const registerSaveHandler = canvasSave?.registerSaveHandler;

  const { saveNow } = useCanvasAutosave({
    projectId,
    nodes,
    edges,
    isLoaded: effectiveIsLoaded,
    onStatusChange: setSaveStatus,
  });

  React.useEffect(() => {
    if (!registerSaveHandler) return;
    return registerSaveHandler(saveNow);
  }, [registerSaveHandler, saveNow]);

  const pendingImport = templateImport?.pendingImport ?? null;
  const clearTemplateImport = templateImport?.clearTemplateImport;

  React.useEffect(() => {
    if (!pendingImport || !clearTemplateImport) return;
    if (lastHandledImportIdRef.current === pendingImport.requestId) return;
    lastHandledImportIdRef.current = pendingImport.requestId;

    const { template, requestId } = pendingImport;

    room.batch(() => {
      if (nodes.length > 0 || edges.length > 0) {
        onDelete({ nodes, edges });
      }
      if (template.nodes.length > 0) {
        onNodesChange(
          template.nodes.map((node) => ({
            type: "add",
            item: node,
          }))
        );
      }
      if (template.edges.length > 0) {
        onEdgesChange(
          template.edges.map((edge) => ({
            type: "add",
            item: edge,
          }))
        );
      }
    });

    clearTemplateImport(requestId);

    requestAnimationFrame(() => {
      void reactFlow.fitView({ padding: 0.15, duration: 250 });
    });
  }, [
    pendingImport,
    clearTemplateImport,
    room,
    nodes,
    edges,
    onDelete,
    onNodesChange,
    onEdgesChange,
    reactFlow,
  ]);

  React.useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Delete" && event.key !== "Backspace") return;
      if (isEditableTarget(event.target)) return;

      const selectedNodes = flowNodes.filter((node) => node.selected);
      const selectedEdges = flowEdges.filter((edge) => edge.selected);

      if (selectedNodes.length === 0 && selectedEdges.length === 0) return;

      event.preventDefault();
      onDelete({ nodes: selectedNodes, edges: selectedEdges });
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [flowNodes, flowEdges, onDelete]);

  const handleConnect = React.useCallback(
    (connection: Connection) => {
      if (!connection.source || !connection.target) return;
      const newEdge: CanvasEdge = {
        id: `edge-${connection.source}-${connection.sourceHandle ?? "s"}-${connection.target}-${connection.targetHandle ?? "t"}-${Date.now()}`,
        source: connection.source,
        target: connection.target,
        sourceHandle: connection.sourceHandle ?? null,
        targetHandle: connection.targetHandle ?? null,
        type: "canvasEdge",
        style: defaultEdgeOptions.style,
        markerEnd: defaultEdgeOptions.markerEnd,
        data: { label: "" },
      };
      onEdgesChange([{ type: "add", item: newEdge }]);
    },
    [onEdgesChange]
  );

  const hasDragPreview = dragPreview !== null;

  React.useEffect(() => {
    if (!hasDragPreview) return;
    const clearPreview = () => setDragPreview(null);
    window.addEventListener("dragend", clearPreview);
    window.addEventListener("drop", clearPreview);
    return () => {
      window.removeEventListener("dragend", clearPreview);
      window.removeEventListener("drop", clearPreview);
    };
  }, [hasDragPreview]);

  const handleShapeDragStart = React.useCallback(
    (shape: NodeShape, position: { x: number; y: number }) => {
      setDragPreview({ shape, x: position.x, y: position.y });
    },
    []
  );

  const handleShapeDragEnd = React.useCallback(() => {
    setDragPreview(null);
  }, []);

  const handleDragOver = React.useCallback(
    (event: React.DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      event.dataTransfer.dropEffect = "move";
      const nextX = event.clientX;
      const nextY = event.clientY;
      setDragPreview((prev) => {
        if (!prev) return null;
        if (prev.x === nextX && prev.y === nextY) return prev;
        return { ...prev, x: nextX, y: nextY };
      });
    },
    []
  );

  const handleDrop = React.useCallback(
    (event: React.DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      setDragPreview(null);

      const rawPayload =
        event.dataTransfer.getData(SHAPE_DRAG_DATA_KEY) ||
        event.dataTransfer.getData("text/plain");
      const payload = parseShapeDragPayload(rawPayload);
      if (!payload) return;

      const bounds = canvasWrapperRef.current?.getBoundingClientRect();
      const viewport = reactFlow.getViewport();
      const dropPosition = bounds
        ? {
            x: (event.clientX - bounds.left - viewport.x) / viewport.zoom,
            y: (event.clientY - bounds.top - viewport.y) / viewport.zoom,
          }
        : screenToFlowPosition({
            x: event.clientX,
            y: event.clientY,
          });

      const newNode: CanvasNode = {
        id: generateNodeId(payload.shape),
        type: "canvasNode",
        position: {
          x: dropPosition.x - payload.width / 2,
          y: dropPosition.y - payload.height / 2,
        },
        width: payload.width,
        height: payload.height,
        style: {
          width: payload.width,
          height: payload.height,
        },
        data: {
          label: payload.label ?? "",
          color: payload.color ?? DEFAULT_NODE_COLOR,
          textColor: payload.textColor ?? DEFAULT_NODE_TEXT_COLOR,
          shape: payload.shape,
          ...(payload.componentId ? { componentId: payload.componentId } : {}),
        },
      };

      onNodesChange([{ type: "add", item: newNode }]);
    },
    [onNodesChange, reactFlow, screenToFlowPosition]
  );

  const handleMouseMove = React.useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      const position = screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });
      updateMyPresence({ cursor: position });
    },
    [screenToFlowPosition, updateMyPresence]
  );

  const handleMouseLeave = React.useCallback(() => {
    updateMyPresence({ cursor: null });
  }, [updateMyPresence]);

  const handleInsertCatalogComponent = React.useCallback(
    (comp: CatalogComponent) => {
      if (!canEdit) return;
      const size = SHAPE_DEFAULT_SIZES[comp.defaultShape];
      const viewport = reactFlow.getViewport();
      const bounds = canvasWrapperRef.current?.getBoundingClientRect();
      const centerX = bounds
        ? (bounds.width / 2 - viewport.x) / viewport.zoom
        : 200;
      const centerY = bounds
        ? (bounds.height / 2 - viewport.y) / viewport.zoom
        : 200;

      const newNode: CanvasNode = {
        id: `${comp.id}-${Date.now()}`,
        type: "canvasNode",
        position: {
          x: Math.round(centerX - size.width / 2),
          y: Math.round(centerY - size.height / 2),
        },
        width: size.width,
        height: size.height,
        style: { width: size.width, height: size.height },
        data: {
          label: comp.name,
          shape: comp.defaultShape,
          color: comp.defaultColor,
          textColor: comp.defaultTextColor,
          componentId: comp.id,
        },
      };
      onNodesChange([{ type: "add", item: newNode }]);
    },
    [canEdit, onNodesChange, reactFlow]
  );

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setShowPalette((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const paletteCommands = React.useMemo<PaletteCommand[]>(
    () => [
      { id: "fit", label: "Fit Architecture to View", category: "Navigation", action: () => void reactFlow.fitView({ duration: 250 }) },
      { id: "grid", label: "Toggle Grid", category: "Canvas", action: () => setShowGrid((p) => !p) },
      { id: "snap", label: "Toggle Snap to Grid", category: "Canvas", action: () => setSnapToGrid((p) => !p) },
      { id: "minimap", label: "Toggle Minimap", category: "Canvas", action: () => setShowMinimap((p) => !p) },
      { id: "rulers", label: "Toggle Rulers", category: "Canvas", action: () => setShowRulers((p) => !p) },
      { id: "catalog", label: "Open Technology Component Catalog", category: "Components", action: () => setShowCatalog((p) => !p) },
      { id: "layers", label: "Open Layers Panel", category: "Organization", action: () => setShowLayers((p) => !p) },
      { id: "intel", label: "Open Architecture Intelligence (Lint / STRIDE / Simulator)", category: "Analysis", action: () => setShowIntel((p) => !p) },
      { id: "legend", label: "Toggle Diagram Legend", category: "View", action: () => setShowLegend((p) => !p) },
      { id: "layout-lr", label: "Auto-Layout (Left → Right)", category: "Layout", action: () => applyAutoLayout("LR") },
      { id: "layout-tb", label: "Auto-Layout (Top → Bottom)", category: "Layout", action: () => applyAutoLayout("TB") },
    ],
    [applyAutoLayout, reactFlow]
  );

  return (
    <div
      ref={canvasWrapperRef}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      className="relative h-full w-full bg-base overflow-hidden"
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        defaultEdgeOptions={defaultEdgeOptions}
        onNodesChange={canEdit ? onNodesChange : undefined}
        onEdgesChange={canEdit ? onEdgesChange : undefined}
        onConnect={canEdit ? handleConnect : undefined}
        onDelete={canEdit ? onDelete : undefined}
        onNodeDrag={canEdit ? handleNodeDrag : undefined}
        onNodeDragStop={canEdit ? handleNodeDragStop : undefined}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        deleteKeyCode={canEdit ? ["Backspace", "Delete"] : null}
        nodesDraggable={canEdit}
        nodesConnectable={canEdit}
        selectionOnDrag
        selectionMode={SelectionMode.Partial}
        multiSelectionKeyCode={["Shift", "Meta", "Control"]}
        snapToGrid={snapToGrid}
        snapGrid={[gridSpacing, gridSpacing]}
        connectionMode={ConnectionMode.Loose}
        colorMode="dark"
        className="ghost-canvas !bg-base"
      >
        {showGrid && (
          <Background
            variant={BackgroundVariant.Dots}
            gap={gridSpacing}
            size={1.25}
            color="var(--border-subtle)"
            className="!bg-base"
          />
        )}
        <AlignmentGuides xLines={guides.xLines} yLines={guides.yLines} />
        <CanvasRulers visible={showRulers} />
        {showMinimap && (
          <div data-export-ignore="true">
            <MiniMap
              position="bottom-right"
              nodeColor="#2A2A30"
              maskColor="rgba(8, 8, 9, 0.72)"
              className="!bottom-5 !right-5 !rounded-xl !border !border-surface-border !bg-surface/90 !shadow-xl"
            />
          </div>
        )}
        <LiveCursors />
      </ReactFlow>
      <SelectionToolbar
        selectedCount={selectedNodes.length}
        hasLockedNode={selectedNodes.some((n) => Boolean(n.data?.locked))}
        hasContainerSelected={selectedNodes.some(
          (n) => n.type === "containerNode"
        )}
        canEdit={canEdit}
        onDuplicate={handleDuplicate}
        onToggleLock={handleToggleLock}
        onBringForward={() => handleZOrder("forward")}
        onSendBackward={() => handleZOrder("backward")}
        onGroup={handleGroupSelected}
        onUngroup={handleUngroupSelected}
        onAlign={handleAlign}
        onDistribute={handleDistribute}
      />
      <LayersPanel
        isOpen={showLayers}
        onClose={() => setShowLayers(false)}
        layers={layers}
        canEdit={canEdit}
        onCreateLayer={handleCreateLayer}
        onToggleVisibility={handleToggleLayerVisibility}
        onToggleLock={handleToggleLayerLock}
        onDeleteLayer={handleDeleteLayer}
        onSelectLayerNodes={handleSelectLayerNodes}
      />
      <AutomaticLegend
        isOpen={showLegend}
        onClose={() => setShowLegend(false)}
        nodes={nodes}
        edges={edges}
      />
      <ComponentCatalogDrawer
        isOpen={showCatalog}
        onClose={() => setShowCatalog(false)}
        canEdit={canEdit}
        onInsertComponent={handleInsertCatalogComponent}
      />
      <ArchitectureIntelDrawer
        isOpen={showIntel}
        onClose={() => setShowIntel(false)}
        nodes={nodes}
        edges={edges}
        selectedNodeId={selectedNodes[0]?.id ?? null}
        onHighlightNodes={(ids) => {
          const idSet = new Set(ids);
          onNodesChange(
            nodesRef.current.map((n) => ({
              type: "select",
              id: n.id,
              selected: idSet.has(n.id),
            }))
          );
        }}
      />
      <div
        data-export-ignore="true"
        className="absolute top-4 left-5 z-20 flex flex-wrap items-center gap-1.5"
      >
        <ViewSelector activeView={activeView} onChange={setActiveView} />
        <button
          type="button"
          onClick={() => {
            setShowCatalog((prev) => !prev);
            setShowLayers(false);
            setShowIntel(false);
          }}
          className="rounded-xl border border-surface-border bg-surface/90 px-2.5 py-1 text-[11px] font-medium text-copy-secondary shadow-sm backdrop-blur-md hover:text-copy-primary cursor-pointer"
        >
          Catalog
        </button>
        <button
          type="button"
          onClick={() => {
            setShowLayers((prev) => !prev);
            setShowCatalog(false);
            setShowIntel(false);
          }}
          className="rounded-xl border border-surface-border bg-surface/90 px-2.5 py-1 text-[11px] font-medium text-copy-secondary shadow-sm backdrop-blur-md hover:text-copy-primary cursor-pointer"
        >
          Layers
        </button>
        <button
          type="button"
          onClick={() => {
            setShowIntel((prev) => !prev);
            setShowCatalog(false);
            setShowLayers(false);
          }}
          className="rounded-xl border border-surface-border bg-surface/90 px-2.5 py-1 text-[11px] font-medium text-copy-secondary shadow-sm backdrop-blur-md hover:text-copy-primary cursor-pointer"
        >
          Intel
        </button>
        <button
          type="button"
          onClick={() => setShowLegend((prev) => !prev)}
          className="rounded-xl border border-surface-border bg-surface/90 px-2.5 py-1 text-[11px] font-medium text-copy-secondary shadow-sm backdrop-blur-md hover:text-copy-primary cursor-pointer"
        >
          Legend
        </button>
      </div>
      <CommandPalette
        isOpen={showPalette}
        onClose={() => setShowPalette(false)}
        commands={paletteCommands}
      />
      <PresenceAvatars />
      <CanvasControls
        onZoomIn={() => void reactFlow.zoomIn({ duration: 200 })}
        onZoomOut={() => void reactFlow.zoomOut({ duration: 200 })}
        onFitView={() => void reactFlow.fitView({ duration: 250 })}
        onUndo={undo}
        onRedo={redo}
        onAutoLayoutLR={() => applyAutoLayout("LR")}
        onAutoLayoutTB={() => applyAutoLayout("TB")}
        canUndo={canUndo}
        canRedo={canRedo}
        canEdit={canEdit}
        showGrid={showGrid}
        onToggleGrid={() => setShowGrid((prev) => !prev)}
        gridSpacing={gridSpacing}
        onCycleGridSpacing={() =>
          setGridSpacing((prev) => (prev === 16 ? 24 : prev === 24 ? 32 : 16))
        }
        snapToGrid={snapToGrid}
        onToggleSnap={() => setSnapToGrid((prev) => !prev)}
        showMinimap={showMinimap}
        onToggleMinimap={() => setShowMinimap((prev) => !prev)}
        showRulers={showRulers}
        onToggleRulers={() => setShowRulers((prev) => !prev)}
      />
      {canEdit ? (
        <ShapePanel
          onShapeDragStart={handleShapeDragStart}
          onShapeDragEnd={handleShapeDragEnd}
        />
      ) : (
        <div
          data-export-ignore="true"
          className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 rounded-full border border-surface-border bg-surface/90 px-4 py-1.5 text-xs text-copy-muted shadow-lg backdrop-blur-md"
        >
          View-only access — editing is disabled
        </div>
      )}
      {dragPreview ? (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-50 opacity-70"
          style={{
            left: dragPreview.x,
            top: dragPreview.y,
            width: SHAPE_DEFAULT_SIZES[dragPreview.shape].width,
            height: SHAPE_DEFAULT_SIZES[dragPreview.shape].height,
            transform: "translate(-50%, -50%)",
          }}
        >
          <ShapeVisual
            shape={dragPreview.shape}
            width={SHAPE_DEFAULT_SIZES[dragPreview.shape].width}
            height={SHAPE_DEFAULT_SIZES[dragPreview.shape].height}
            fillColor={DEFAULT_NODE_COLOR}
            strokeColor="var(--accent-primary)"
            strokeWidth={1.5}
          />
        </div>
      ) : null}
    </div>
  );
}

export function CanvasView({
  projectId,
  hasSavedCanvas = false,
  canEdit = true,
}: CanvasViewProps) {
  return (
    <ReactFlowProvider>
      <CanvasFlowInner
        projectId={projectId}
        hasSavedCanvas={hasSavedCanvas}
        canEdit={canEdit}
      />
    </ReactFlowProvider>
  );
}
