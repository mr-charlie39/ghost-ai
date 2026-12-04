"use client";

import * as React from "react";
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignHorizontalDistributeCenter,
  AlignLeft,
  AlignRight,
  AlignStartVertical,
  AlignVerticalDistributeCenter,
  ArrowDownToLine,
  ArrowUpToLine,
  Copy,
  Group,
  Lock,
  Ungroup,
  Unlock,
} from "lucide-react";
import type { AlignMode, DistributeAxis } from "@/lib/canvas-operations";
import { cn } from "@/lib/utils";

export interface SelectionToolbarProps {
  selectedCount: number;
  hasLockedNode: boolean;
  hasContainerSelected?: boolean;
  canEdit: boolean;
  onDuplicate: () => void;
  onToggleLock: () => void;
  onBringForward: () => void;
  onSendBackward: () => void;
  onGroup?: () => void;
  onUngroup?: () => void;
  onAlign: (mode: AlignMode) => void;
  onDistribute: (axis: DistributeAxis) => void;
}

const BTN_CLASS = cn(
  "flex h-7 w-7 items-center justify-center rounded-lg",
  "text-copy-secondary transition-colors cursor-pointer",
  "hover:bg-elevated hover:text-copy-primary",
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50"
);

export function SelectionToolbar({
  selectedCount,
  hasLockedNode,
  hasContainerSelected = false,
  canEdit,
  onDuplicate,
  onToggleLock,
  onBringForward,
  onSendBackward,
  onGroup,
  onUngroup,
  onAlign,
  onDistribute,
}: SelectionToolbarProps) {
  if (!canEdit || selectedCount === 0) return null;

  return (
    <div
      data-export-ignore="true"
      role="toolbar"
      aria-label="Selection actions"
      onPointerDown={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      className="absolute top-4 left-1/2 z-20 flex -translate-x-1/2 items-center gap-0.5 rounded-2xl border border-surface-border bg-surface/95 px-2 py-1 shadow-xl backdrop-blur-md"
    >
      <span className="px-1.5 text-[11px] font-medium text-copy-muted">
        {selectedCount} selected
      </span>

      <div className="mx-1 h-4 w-px bg-surface-border" aria-hidden="true" />

      <button
        type="button"
        onClick={onDuplicate}
        title="Duplicate (Ctrl/Cmd+D)"
        aria-label="Duplicate selection"
        className={BTN_CLASS}
      >
        <Copy className="h-3.5 w-3.5" />
      </button>

      <button
        type="button"
        onClick={onToggleLock}
        title={hasLockedNode ? "Unlock selected" : "Lock selected"}
        aria-label={hasLockedNode ? "Unlock selected" : "Lock selected"}
        className={cn(BTN_CLASS, hasLockedNode && "text-brand")}
      >
        {hasLockedNode ? (
          <Unlock className="h-3.5 w-3.5" />
        ) : (
          <Lock className="h-3.5 w-3.5" />
        )}
      </button>

      <button
        type="button"
        onClick={onBringForward}
        title="Bring forward"
        aria-label="Bring forward"
        className={BTN_CLASS}
      >
        <ArrowUpToLine className="h-3.5 w-3.5" />
      </button>

      <button
        type="button"
        onClick={onSendBackward}
        title="Send backward"
        aria-label="Send backward"
        className={BTN_CLASS}
      >
        <ArrowDownToLine className="h-3.5 w-3.5" />
      </button>

      {onGroup && selectedCount >= 1 && (
        <button
          type="button"
          onClick={onGroup}
          title="Group into container"
          aria-label="Group into container"
          className={BTN_CLASS}
        >
          <Group className="h-3.5 w-3.5" />
        </button>
      )}

      {onUngroup && hasContainerSelected && (
        <button
          type="button"
          onClick={onUngroup}
          title="Ungroup container"
          aria-label="Ungroup container"
          className={BTN_CLASS}
        >
          <Ungroup className="h-3.5 w-3.5" />
        </button>
      )}

      {selectedCount >= 2 && (
        <>
          <div className="mx-1 h-4 w-px bg-surface-border" aria-hidden="true" />
          <button
            type="button"
            onClick={() => onAlign("left")}
            title="Align left"
            aria-label="Align left"
            className={BTN_CLASS}
          >
            <AlignLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onAlign("center")}
            title="Align center"
            aria-label="Align center"
            className={BTN_CLASS}
          >
            <AlignCenterHorizontal className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onAlign("right")}
            title="Align right"
            aria-label="Align right"
            className={BTN_CLASS}
          >
            <AlignRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onAlign("top")}
            title="Align top"
            aria-label="Align top"
            className={BTN_CLASS}
          >
            <AlignStartVertical className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onAlign("middle")}
            title="Align middle"
            aria-label="Align middle"
            className={BTN_CLASS}
          >
            <AlignCenterVertical className="h-3.5 w-3.5" />
          </button>
        </>
      )}

      {selectedCount >= 3 && (
        <>
          <div className="mx-1 h-4 w-px bg-surface-border" aria-hidden="true" />
          <button
            type="button"
            onClick={() => onDistribute("horizontal")}
            title="Distribute horizontally"
            aria-label="Distribute horizontally"
            className={BTN_CLASS}
          >
            <AlignHorizontalDistributeCenter className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onDistribute("vertical")}
            title="Distribute vertically"
            aria-label="Distribute vertically"
            className={BTN_CLASS}
          >
            <AlignVerticalDistributeCenter className="h-3.5 w-3.5" />
          </button>
        </>
      )}
    </div>
  );
}
