"use client";

import * as React from "react";
import {
  BaseEdge,
  EdgeLabelRenderer,
  useReactFlow,
  type EdgeProps,
} from "@xyflow/react";
import { SlidersHorizontal } from "lucide-react";
import { EdgePropertiesPopover } from "@/components/canvas/edge-properties-popover";
import {
  computeEdgePath,
  getEdgeStrokeDasharray,
  resolveMarkerConfig,
} from "@/lib/edge-utils";
import { cn } from "@/lib/utils";
import type { CanvasEdge, CanvasEdgeData, CanvasNode } from "@/types/canvas";

export const CanvasEdgeComponent = React.memo(function CanvasEdgeComponent({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style,
  data,
  selected,
}: EdgeProps<CanvasEdge>) {
  const { updateEdgeData } = useReactFlow<CanvasNode, CanvasEdge>();
  const [isHovered, setIsHovered] = React.useState(false);
  const [isEditing, setIsEditing] = React.useState(false);
  const [isPopoverOpen, setIsPopoverOpen] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const label = typeof data?.label === "string" ? data.label : "";
  const protocol = typeof data?.protocol === "string" ? data.protocol : "";
  const lineStyle = data?.lineStyle ?? "solid";
  const direction = data?.direction ?? "forward";
  const routing = data?.routing ?? "smoothstep";
  const animated = Boolean(data?.animated);
  const isActive = Boolean(selected || isHovered || isEditing || isPopoverOpen);

  const [edgePath, labelX, labelY] = computeEdgePath({
    routing,
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
  });

  React.useEffect(() => {
    if (!isEditing) return;
    const input = inputRef.current;
    if (!input) return;
    input.focus();
    input.select();
  }, [isEditing]);

  React.useEffect(() => {
    if (!selected) {
      setIsPopoverOpen(false);
    }
  }, [selected]);

  const handleStartEditing = (event: React.MouseEvent) => {
    event.stopPropagation();
    setIsEditing(true);
  };

  const handleStopEditing = () => {
    setIsEditing(false);
  };

  const handleLabelChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    updateEdgeData(id, { label: event.target.value });
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" || event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      setIsEditing(false);
    }
  };

  const handleEdgeKeyDown = (event: React.KeyboardEvent<SVGGElement>) => {
    if (!selected) return;
    if (event.key === "Enter" || event.key === "F2") {
      event.preventDefault();
      event.stopPropagation();
      setIsEditing(true);
    }
  };

  const handleDataPatch = React.useCallback(
    (patch: Partial<CanvasEdgeData>) => {
      updateEdgeData(id, patch);
    },
    [id, updateEdgeData]
  );

  const resolvedStroke = selected
    ? "var(--accent-primary)"
    : isHovered
      ? "var(--text-primary)"
      : (data?.strokeColor ?? style?.stroke ?? "var(--text-secondary)");

  const strokeWidth = data?.strokeWidth ?? (Number(style?.strokeWidth) || 1.5);
  const strokeDasharray = getEdgeStrokeDasharray(lineStyle);
  const { hasStart, hasEnd } = resolveMarkerConfig(direction);
  const safeId = id.replace(/[^a-zA-Z0-9_-]/g, "_");
  const startMarkerId = `ghost-arrow-start-${safeId}`;
  const endMarkerId = `ghost-arrow-end-${safeId}`;

  const displayBadge = [protocol, label].filter(Boolean).join(" · ");

  return (
    <>
      <defs>
        {hasStart && (
          <marker
            id={startMarkerId}
            markerWidth="12"
            markerHeight="12"
            refX="2"
            refY="6"
            orient="auto"
            markerUnits="strokeWidth"
          >
            <path d="M 10 2 L 2 6 L 10 10 z" fill={resolvedStroke} />
          </marker>
        )}
        {hasEnd && (
          <marker
            id={endMarkerId}
            markerWidth="12"
            markerHeight="12"
            refX="10"
            refY="6"
            orient="auto"
            markerUnits="strokeWidth"
          >
            <path d="M 2 2 L 10 6 L 2 10 z" fill={resolvedStroke} />
          </marker>
        )}
      </defs>

      <g
        tabIndex={selected ? 0 : -1}
        onKeyDown={handleEdgeKeyDown}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onDoubleClick={handleStartEditing}
      >
        <BaseEdge
          id={id}
          path={edgePath}
          markerStart={hasStart ? `url(#${startMarkerId})` : undefined}
          markerEnd={hasEnd ? `url(#${endMarkerId})` : undefined}
          interactionWidth={20}
          style={{
            ...style,
            stroke: resolvedStroke,
            strokeWidth,
            strokeDasharray,
            strokeLinecap: "round",
            opacity: isActive ? 1 : 0.72,
            transition: "opacity 150ms ease, stroke 150ms ease",
          }}
        />
        {animated && (
          <circle
            r={3}
            fill="var(--accent-primary)"
            className="pointer-events-none motion-reduce:hidden"
          >
            <animateMotion dur="2.2s" repeatCount="indefinite" path={edgePath} />
          </circle>
        )}
      </g>

      {(isEditing || displayBadge || isActive) && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: "absolute",
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
              pointerEvents: "all",
            }}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            onDoubleClick={handleStartEditing}
            onPointerDown={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            className="nodrag nopan nowheel z-10 flex flex-col items-center gap-1.5"
          >
            <div className="flex items-center gap-1">
              {isEditing ? (
                <div className="relative inline-grid items-center">
                  <span
                    aria-hidden="true"
                    className="invisible col-start-1 row-start-1 whitespace-pre px-2.5 py-0.5 text-xs font-medium"
                  >
                    {label || "Add label"}
                  </span>
                  <input
                    ref={inputRef}
                    type="text"
                    value={label}
                    placeholder="Add label"
                    onChange={handleLabelChange}
                    onBlur={handleStopEditing}
                    onKeyDown={handleKeyDown}
                    onPointerDown={(e) => e.stopPropagation()}
                    onMouseDown={(e) => e.stopPropagation()}
                    aria-label="Edge label"
                    className="nodrag nopan nowheel col-start-1 row-start-1 w-full min-w-[4rem] rounded-full border border-brand bg-elevated px-2.5 py-0.5 text-center text-xs font-medium text-copy-primary shadow-md placeholder:text-copy-faint focus:outline-none"
                  />
                </div>
              ) : displayBadge ? (
                <span
                  className={cn(
                    "inline-block cursor-pointer rounded-full border px-2.5 py-0.5 text-xs font-medium shadow-xs backdrop-blur-xs transition-colors",
                    selected
                      ? "border-brand bg-elevated text-copy-primary"
                      : isHovered
                        ? "border-border-subtle bg-elevated text-copy-primary"
                        : "border-surface-border bg-surface/90 text-copy-secondary"
                  )}
                >
                  {displayBadge}
                </span>
              ) : (
                <span className="inline-block cursor-pointer rounded-full border border-dashed border-border-subtle bg-surface/80 px-2 py-0.5 text-[11px] font-medium text-copy-faint opacity-75 backdrop-blur-xs">
                  Add label
                </span>
              )}

              {selected && !isEditing && (
                <button
                  type="button"
                  data-export-ignore="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsPopoverOpen((prev) => !prev);
                  }}
                  aria-label="Edit connection properties"
                  title="Connection properties"
                  className={cn(
                    "flex h-6 w-6 items-center justify-center rounded-full border border-surface-border bg-surface/95 text-copy-secondary shadow-sm transition-colors hover:border-brand/50 hover:text-copy-primary cursor-pointer",
                    isPopoverOpen && "border-brand text-brand"
                  )}
                >
                  <SlidersHorizontal className="h-3 w-3" />
                </button>
              )}
            </div>

            {selected && isPopoverOpen && (
              <EdgePropertiesPopover
                data={data ?? {}}
                onChange={handleDataPatch}
                onClose={() => setIsPopoverOpen(false)}
              />
            )}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
});
