"use client";

import * as React from "react";
import type { LayoutDirection } from "@/lib/canvas-layout";
import type { CanvasEdge, CanvasNode } from "@/types/canvas";
import type { ProjectRole } from "@/types/collaborator";

export interface WorkspaceBridgeValue {
  projectId?: string;
  userRole: ProjectRole;
  canEdit: boolean;
  selectedNodeId: string | null;
  selectedNodeLabel: string | null;
  setSelectedNode: (id: string | null, label: string | null) => void;
  commentCounts: Record<string, number>;
  setCommentCounts: React.Dispatch<React.SetStateAction<Record<string, number>>>;
  registerCanvasHandlers: (handlers: {
    getSnapshot: () => { nodes: CanvasNode[]; edges: CanvasEdge[] };
    focusNode: (nodeId: string) => void;
    restoreCanvas: (nodes: CanvasNode[], edges: CanvasEdge[]) => void;
    applyAutoLayout: (direction: LayoutDirection) => void;
  }) => void;
  getSnapshot: () => { nodes: CanvasNode[]; edges: CanvasEdge[] };
  focusNode: (nodeId: string) => void;
  restoreCanvas: (nodes: CanvasNode[], edges: CanvasEdge[]) => void;
  applyAutoLayout: (direction: LayoutDirection) => void;
  isExportOpen: boolean;
  setIsExportOpen: (open: boolean) => void;
  isCommentsOpen: boolean;
  setIsCommentsOpen: (open: boolean) => void;
  isHistoryOpen: boolean;
  setIsHistoryOpen: (open: boolean) => void;
  isReviewOpen: boolean;
  setIsReviewOpen: (open: boolean) => void;
}

const WorkspaceBridgeContext =
  React.createContext<WorkspaceBridgeValue | null>(null);

export function WorkspaceBridgeProvider({
  projectId,
  userRole = "OWNER",
  canEdit = true,
  children,
}: {
  projectId?: string;
  userRole?: ProjectRole;
  canEdit?: boolean;
  children: React.ReactNode;
}) {
  const [selectedNodeId, setSelectedNodeId] = React.useState<string | null>(null);
  const [selectedNodeLabel, setSelectedNodeLabel] = React.useState<string | null>(
    null
  );
  const [commentCounts, setCommentCounts] = React.useState<Record<string, number>>(
    {}
  );
  const [isExportOpen, setIsExportOpen] = React.useState(false);
  const [isCommentsOpen, setIsCommentsOpen] = React.useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = React.useState(false);
  const [isReviewOpen, setIsReviewOpen] = React.useState(false);

  const handlersRef = React.useRef<{
    getSnapshot: () => { nodes: CanvasNode[]; edges: CanvasEdge[] };
    focusNode: (nodeId: string) => void;
    restoreCanvas: (nodes: CanvasNode[], edges: CanvasEdge[]) => void;
    applyAutoLayout: (direction: LayoutDirection) => void;
  }>({
    getSnapshot: () => ({ nodes: [], edges: [] }),
    focusNode: () => {},
    restoreCanvas: () => {},
    applyAutoLayout: () => {},
  });

  const registerCanvasHandlers = React.useCallback(
    (handlers: {
      getSnapshot: () => { nodes: CanvasNode[]; edges: CanvasEdge[] };
      focusNode: (nodeId: string) => void;
      restoreCanvas: (nodes: CanvasNode[], edges: CanvasEdge[]) => void;
      applyAutoLayout: (direction: LayoutDirection) => void;
    }) => {
      handlersRef.current = handlers;
    },
    []
  );

  const setSelectedNode = React.useCallback(
    (id: string | null, label: string | null) => {
      setSelectedNodeId(id);
      setSelectedNodeLabel(label);
    },
    []
  );

  const value = React.useMemo<WorkspaceBridgeValue>(
    () => ({
      projectId,
      userRole,
      canEdit,
      selectedNodeId,
      selectedNodeLabel,
      setSelectedNode,
      commentCounts,
      setCommentCounts,
      registerCanvasHandlers,
      getSnapshot: () => handlersRef.current.getSnapshot(),
      focusNode: (nodeId: string) => handlersRef.current.focusNode(nodeId),
      restoreCanvas: (nodes: CanvasNode[], edges: CanvasEdge[]) =>
        handlersRef.current.restoreCanvas(nodes, edges),
      applyAutoLayout: (direction: LayoutDirection) =>
        handlersRef.current.applyAutoLayout(direction),
      isExportOpen,
      setIsExportOpen,
      isCommentsOpen,
      setIsCommentsOpen,
      isHistoryOpen,
      setIsHistoryOpen,
      isReviewOpen,
      setIsReviewOpen,
    }),
    [
      projectId,
      userRole,
      canEdit,
      selectedNodeId,
      selectedNodeLabel,
      setSelectedNode,
      commentCounts,
      registerCanvasHandlers,
      isExportOpen,
      isCommentsOpen,
      isHistoryOpen,
      isReviewOpen,
    ]
  );

  return (
    <WorkspaceBridgeContext.Provider value={value}>
      {children}
    </WorkspaceBridgeContext.Provider>
  );
}

export function useWorkspaceBridge(): WorkspaceBridgeValue | null {
  return React.useContext(WorkspaceBridgeContext);
}
