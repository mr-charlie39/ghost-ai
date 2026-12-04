"use client";

import * as React from "react";
import {
  ArrowDownUp,
  ArrowLeftRight,
  Grid,
  Magnet,
  Map as MapIcon,
  Maximize2,
  Redo2,
  Ruler,
  Undo2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type GridSpacing = 16 | 24 | 32;

export interface CanvasControlsProps {
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFitView: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onAutoLayoutLR?: () => void;
  onAutoLayoutTB?: () => void;
  canUndo: boolean;
  canRedo: boolean;
  canEdit?: boolean;
  showGrid?: boolean;
  onToggleGrid?: () => void;
  gridSpacing?: GridSpacing;
  onCycleGridSpacing?: () => void;
  snapToGrid?: boolean;
  onToggleSnap?: () => void;
  showMinimap?: boolean;
  onToggleMinimap?: () => void;
  showRulers?: boolean;
  onToggleRulers?: () => void;
}

const CONTROL_BUTTON_CLASS = cn(
  "flex h-8 w-8 items-center justify-center rounded-full",
  "text-copy-secondary transition-colors select-none cursor-pointer",
  "hover:bg-elevated hover:text-copy-primary",
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50",
  "disabled:pointer-events-none disabled:opacity-35"
);

export function CanvasControls({
  onZoomIn,
  onZoomOut,
  onFitView,
  onUndo,
  onRedo,
  onAutoLayoutLR,
  onAutoLayoutTB,
  canUndo,
  canRedo,
  canEdit = true,
  showGrid = true,
  onToggleGrid,
  gridSpacing = 24,
  onCycleGridSpacing,
  snapToGrid = false,
  onToggleSnap,
  showMinimap = false,
  onToggleMinimap,
  showRulers = false,
  onToggleRulers,
}: CanvasControlsProps) {
  return (
    <div
      role="toolbar"
      aria-label="Canvas controls"
      data-export-ignore="true"
      onPointerDown={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      className={cn(
        "absolute bottom-5 left-5 z-20",
        "flex items-center gap-1 rounded-full border border-surface-border",
        "bg-surface/90 px-2 py-1.5 shadow-xl backdrop-blur-md"
      )}
    >
      <div className="flex items-center gap-0.5">
        <button
          type="button"
          onClick={onZoomOut}
          title="Zoom out (-)"
          aria-label="Zoom out"
          className={CONTROL_BUTTON_CLASS}
        >
          <ZoomOut className="h-4 w-4" strokeWidth={1.75} />
        </button>
        <button
          type="button"
          onClick={onFitView}
          title="Fit view"
          aria-label="Fit view"
          className={CONTROL_BUTTON_CLASS}
        >
          <Maximize2 className="h-4 w-4" strokeWidth={1.75} />
        </button>
        <button
          type="button"
          onClick={onZoomIn}
          title="Zoom in (+)"
          aria-label="Zoom in"
          className={CONTROL_BUTTON_CLASS}
        >
          <ZoomIn className="h-4 w-4" strokeWidth={1.75} />
        </button>
      </div>

      <div className="mx-1 h-5 w-px bg-surface-border" aria-hidden="true" />

      <div className="flex items-center gap-0.5">
        <button
          type="button"
          onClick={onUndo}
          disabled={!canEdit || !canUndo}
          title={canEdit ? "Undo (Ctrl/Cmd+Z)" : "Read-only mode"}
          aria-label="Undo"
          className={CONTROL_BUTTON_CLASS}
        >
          <Undo2 className="h-4 w-4" strokeWidth={1.75} />
        </button>
        <button
          type="button"
          onClick={onRedo}
          disabled={!canEdit || !canRedo}
          title={canEdit ? "Redo (Ctrl/Cmd+Shift+Z)" : "Read-only mode"}
          aria-label="Redo"
          className={CONTROL_BUTTON_CLASS}
        >
          <Redo2 className="h-4 w-4" strokeWidth={1.75} />
        </button>
      </div>

      {(onAutoLayoutLR || onAutoLayoutTB) && (
        <>
          <div className="mx-1 h-5 w-px bg-surface-border" aria-hidden="true" />
          <div className="flex items-center gap-0.5">
            {onAutoLayoutLR && (
              <button
                type="button"
                onClick={onAutoLayoutLR}
                disabled={!canEdit}
                title={
                  canEdit
                    ? "Auto-layout (Left → Right)"
                    : "Auto-layout disabled in read-only mode"
                }
                aria-label="Auto-layout left to right"
                className={CONTROL_BUTTON_CLASS}
              >
                <ArrowLeftRight className="h-4 w-4" strokeWidth={1.75} />
              </button>
            )}
            {onAutoLayoutTB && (
              <button
                type="button"
                onClick={onAutoLayoutTB}
                disabled={!canEdit}
                title={
                  canEdit
                    ? "Auto-layout (Top → Bottom)"
                    : "Auto-layout disabled in read-only mode"
                }
                aria-label="Auto-layout top to bottom"
                className={CONTROL_BUTTON_CLASS}
              >
                <ArrowDownUp className="h-4 w-4" strokeWidth={1.75} />
              </button>
            )}
          </div>
        </>
      )}

      {(onToggleGrid || onToggleSnap || onToggleMinimap || onToggleRulers) && (
        <>
          <div className="mx-1 h-5 w-px bg-surface-border" aria-hidden="true" />
          <div className="flex items-center gap-0.5">
            {onToggleGrid && (
              <button
                type="button"
                onClick={onToggleGrid}
                title={showGrid ? "Hide grid" : "Show grid"}
                aria-label="Toggle grid"
                aria-pressed={showGrid}
                className={cn(CONTROL_BUTTON_CLASS, showGrid && "text-brand bg-brand/10")}
              >
                <Grid className="h-4 w-4" strokeWidth={1.75} />
              </button>
            )}
            {onCycleGridSpacing && showGrid && (
              <button
                type="button"
                onClick={onCycleGridSpacing}
                title={`Grid spacing: ${gridSpacing}px (click to cycle)`}
                aria-label={`Grid spacing ${gridSpacing} pixels`}
                className="flex h-8 items-center justify-center rounded-full px-1.5 font-mono text-[10px] font-medium text-copy-secondary hover:bg-elevated hover:text-copy-primary cursor-pointer"
              >
                {gridSpacing}
              </button>
            )}
            {onToggleSnap && (
              <button
                type="button"
                onClick={onToggleSnap}
                title={snapToGrid ? "Snap to grid: ON" : "Snap to grid: OFF"}
                aria-label="Toggle snap to grid"
                aria-pressed={snapToGrid}
                className={cn(CONTROL_BUTTON_CLASS, snapToGrid && "text-brand bg-brand/10")}
              >
                <Magnet className="h-4 w-4" strokeWidth={1.75} />
              </button>
            )}
            {onToggleRulers && (
              <button
                type="button"
                onClick={onToggleRulers}
                title={showRulers ? "Hide rulers" : "Show rulers"}
                aria-label="Toggle rulers"
                aria-pressed={showRulers}
                className={cn(CONTROL_BUTTON_CLASS, showRulers && "text-brand bg-brand/10")}
              >
                <Ruler className="h-4 w-4" strokeWidth={1.75} />
              </button>
            )}
            {onToggleMinimap && (
              <button
                type="button"
                onClick={onToggleMinimap}
                title={showMinimap ? "Hide minimap" : "Show minimap"}
                aria-label="Toggle minimap"
                aria-pressed={showMinimap}
                className={cn(CONTROL_BUTTON_CLASS, showMinimap && "text-brand bg-brand/10")}
              >
                <MapIcon className="h-4 w-4" strokeWidth={1.75} />
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
