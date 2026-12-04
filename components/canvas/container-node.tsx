"use client";

import * as React from "react";
import {
  Handle,
  NodeResizer,
  Position,
  useReactFlow,
  type NodeProps,
} from "@xyflow/react";
import { ChevronDown, ChevronRight, Lock } from "lucide-react";
import { CONTAINER_PRESETS } from "@/lib/container-presets";
import { cn } from "@/lib/utils";
import type { CanvasNode, ContainerPresetType } from "@/types/canvas";

export const ContainerNodeComponent = React.memo(function ContainerNodeComponent({
  id,
  data,
  selected,
}: NodeProps<CanvasNode>) {
  const { updateNodeData, getNodes, setNodes } = useReactFlow<CanvasNode>();
  const [isEditing, setIsEditing] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const presetType: ContainerPresetType =
    data.containerType ?? "system-boundary";
  const preset =
    CONTAINER_PRESETS[presetType] ?? CONTAINER_PRESETS["system-boundary"];
  const isCollapsed = Boolean(data.isCollapsed);
  const isLocked = Boolean(data.locked);
  const fillColor = data.color ?? preset.color;
  const textColor = data.textColor ?? preset.textColor;
  const borderStyle = data.borderStyle ?? preset.borderStyle;

  React.useEffect(() => {
    if (!isEditing) return;
    inputRef.current?.focus();
    inputRef.current?.select();
  }, [isEditing]);

  const handleToggleCollapse = (e: React.MouseEvent) => {
    e.stopPropagation();
    const nextCollapsed = !isCollapsed;
    const allNodes = getNodes();
    setNodes(
      allNodes.map((n) => {
        if (n.id === id) {
          return {
            ...n,
            height: nextCollapsed ? 52 : (n.height && n.height > 60 ? n.height : preset.defaultSize.height),
            style: {
              ...n.style,
              height: nextCollapsed ? 52 : (n.height && n.height > 60 ? n.height : preset.defaultSize.height),
            },
            data: { ...n.data, isCollapsed: nextCollapsed },
          };
        }
        if (n.parentId === id) {
          return { ...n, hidden: nextCollapsed };
        }
        return n;
      })
    );
  };

  return (
    <div
      className={cn(
        "group relative h-full w-full rounded-2xl transition-colors select-none",
        borderStyle === "dashed"
          ? "border-dashed"
          : borderStyle === "dotted"
            ? "border-dotted"
            : "border-solid"
      )}
      style={{
        backgroundColor: `${fillColor}44`,
        borderWidth: selected ? 2 : 1.5,
        borderColor: selected ? "var(--accent-primary)" : `${textColor}55`,
      }}
    >
      <NodeResizer
        isVisible={Boolean(selected) && !isLocked && !isCollapsed}
        minWidth={200}
        minHeight={120}
        lineClassName="!border-brand/50"
        handleClassName="!h-2 !w-2 !rounded-sm !border !border-brand !bg-surface"
      />

      <div
        onDoubleClick={(e) => {
          e.stopPropagation();
          setIsEditing(true);
        }}
        className="flex items-center justify-between gap-2 rounded-t-2xl border-b border-surface-border/60 bg-surface/75 px-3 py-1.5 backdrop-blur-xs"
      >
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={handleToggleCollapse}
            onPointerDown={(e) => e.stopPropagation()}
            aria-label={isCollapsed ? "Expand container" : "Collapse container"}
            className="nodrag rounded p-0.5 text-copy-muted hover:bg-subtle hover:text-copy-primary cursor-pointer"
          >
            {isCollapsed ? (
              <ChevronRight className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>

          <span
            className="rounded px-1.5 py-0.5 font-mono text-[9px] font-semibold tracking-wider"
            style={{
              backgroundColor: `${textColor}1F`,
              color: textColor,
            }}
          >
            {preset.badge}
          </span>

          {isEditing ? (
            <input
              ref={inputRef}
              type="text"
              value={data.label ?? ""}
              onChange={(e) => updateNodeData(id, { label: e.target.value })}
              onBlur={() => setIsEditing(false)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === "Escape") {
                  e.preventDefault();
                  setIsEditing(false);
                }
              }}
              onPointerDown={(e) => e.stopPropagation()}
              className="nodrag nopan nowheel rounded bg-base px-1.5 py-0.5 text-xs font-semibold text-copy-primary focus:outline-none focus:ring-1 focus:ring-brand"
            />
          ) : (
            <span className="truncate text-xs font-semibold text-copy-primary">
              {data.label || preset.label}
            </span>
          )}
        </div>

        {isLocked && (
          <Lock className="h-3 w-3 shrink-0 text-copy-muted" aria-label="Locked" />
        )}
      </div>

      <Handle
        id="top"
        type="source"
        position={Position.Top}
        className="!h-2.5 !w-2.5 !rounded-full !border !border-border-default !bg-white opacity-0 transition-opacity group-hover:opacity-100"
      />
      <Handle
        id="right"
        type="source"
        position={Position.Right}
        className="!h-2.5 !w-2.5 !rounded-full !border !border-border-default !bg-white opacity-0 transition-opacity group-hover:opacity-100"
      />
      <Handle
        id="bottom"
        type="source"
        position={Position.Bottom}
        className="!h-2.5 !w-2.5 !rounded-full !border !border-border-default !bg-white opacity-0 transition-opacity group-hover:opacity-100"
      />
      <Handle
        id="left"
        type="source"
        position={Position.Left}
        className="!h-2.5 !w-2.5 !rounded-full !border !border-border-default !bg-white opacity-0 transition-opacity group-hover:opacity-100"
      />
    </div>
  );
});
