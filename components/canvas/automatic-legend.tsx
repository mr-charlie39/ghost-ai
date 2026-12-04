"use client";

import * as React from "react";
import { BookOpen, X } from "lucide-react";
import { SHAPE_REGISTRY } from "@/lib/shape-registry";
import type { CanvasEdge, CanvasNode, NodeShape } from "@/types/canvas";

export interface AutomaticLegendProps {
  isOpen: boolean;
  onClose: () => void;
  nodes: readonly CanvasNode[];
  edges: readonly CanvasEdge[];
}

export function AutomaticLegend({
  isOpen,
  onClose,
  nodes,
  edges,
}: AutomaticLegendProps) {
  const usedShapes = React.useMemo(() => {
    const seen = new Set<NodeShape>();
    for (const n of nodes) {
      seen.add(n.data?.shape ?? "rectangle");
    }
    return Array.from(seen).map((s) => SHAPE_REGISTRY[s]);
  }, [nodes]);

  const usedRelations = React.useMemo(() => {
    const seen = new Set<string>();
    for (const e of edges) {
      seen.add(e.data?.relationshipType ?? "synchronous");
    }
    return Array.from(seen);
  }, [edges]);

  if (!isOpen) return null;

  return (
    <div
      data-export-ignore="true"
      role="region"
      aria-label="Architecture legend"
      onPointerDown={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      className="absolute bottom-20 right-5 z-20 w-56 rounded-2xl border border-surface-border bg-surface/95 p-3 text-xs text-copy-primary shadow-xl backdrop-blur-md"
    >
      <div className="mb-2 flex items-center justify-between border-b border-surface-border pb-1.5">
        <div className="flex items-center gap-1.5 font-semibold">
          <BookOpen className="h-3.5 w-3.5 text-brand" />
          <span>Diagram Legend</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close legend"
          className="rounded p-0.5 text-copy-muted hover:bg-subtle hover:text-copy-primary cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {usedShapes.length === 0 && usedRelations.length === 0 ? (
        <p className="text-[11px] text-copy-muted">
          Add nodes or edges to populate the legend.
        </p>
      ) : (
        <div className="space-y-2.5">
          {usedShapes.length > 0 && (
            <div>
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-copy-faint">
                Components
              </p>
              <ul className="space-y-1">
                {usedShapes.map((shape) => (
                  <li
                    key={shape.id}
                    className="flex items-center justify-between text-[11px] text-copy-secondary"
                  >
                    <span>{shape.label}</span>
                    <span className="font-mono text-[10px] text-copy-faint">
                      {shape.category}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {usedRelations.length > 0 && (
            <div>
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-copy-faint">
                Connections
              </p>
              <ul className="space-y-1">
                {usedRelations.map((rel) => (
                  <li
                    key={rel}
                    className="flex items-center gap-2 text-[11px] capitalize text-copy-secondary"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-brand" />
                    <span>{rel}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
