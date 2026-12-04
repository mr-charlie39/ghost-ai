"use client";

import * as React from "react";
import { X } from "lucide-react";
import {
  EDGE_COLORS,
  EDGE_DATA_FORMATS,
  EDGE_PROTOCOLS,
} from "@/lib/edge-utils";
import type {
  CanvasEdgeData,
  EdgeConnectorRouting,
  EdgeDirection,
  EdgeLineStyle,
  EdgeRelationshipType,
} from "@/types/canvas";
import { cn } from "@/lib/utils";

export interface EdgePropertiesPopoverProps {
  data: CanvasEdgeData;
  onChange: (patch: Partial<CanvasEdgeData>) => void;
  onClose: () => void;
  canEdit?: boolean;
}

export function EdgePropertiesPopover({
  data,
  onChange,
  onClose,
  canEdit = true,
}: EdgePropertiesPopoverProps) {
  const lineStyle: EdgeLineStyle = data.lineStyle ?? "solid";
  const relationshipType: EdgeRelationshipType =
    data.relationshipType ?? "synchronous";
  const direction: EdgeDirection = data.direction ?? "forward";
  const routing: EdgeConnectorRouting = data.routing ?? "smoothstep";
  const strokeWidth = data.strokeWidth ?? 1.5;
  const strokeColor = data.strokeColor ?? "var(--text-secondary)";
  const animated = Boolean(data.animated);

  return (
    <div
      data-export-ignore="true"
      role="dialog"
      aria-label="Edge properties"
      onPointerDown={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      className="nodrag nopan nowheel w-72 rounded-2xl border border-surface-border bg-surface/95 p-3 text-xs text-copy-primary shadow-2xl backdrop-blur-md"
    >
      <div className="mb-2.5 flex items-center justify-between border-b border-surface-border pb-2">
        <span className="font-semibold text-copy-primary">
          Connection Properties
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close edge properties"
          className="rounded-lg p-1 text-copy-muted hover:bg-subtle hover:text-copy-primary cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="space-y-2.5">
        <div>
          <label className="mb-1 block text-[11px] text-copy-muted">Label</label>
          <input
            type="text"
            value={data.label ?? ""}
            disabled={!canEdit}
            onChange={(e) => onChange({ label: e.target.value })}
            placeholder="e.g. REST / JSON"
            className="w-full rounded-xl border border-surface-border bg-base px-2.5 py-1.5 text-xs text-copy-primary placeholder:text-copy-faint focus:border-brand/60 focus:outline-none disabled:opacity-50"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="mb-1 block text-[11px] text-copy-muted">
              Relationship
            </label>
            <select
              value={relationshipType}
              disabled={!canEdit}
              onChange={(e) =>
                onChange({
                  relationshipType: e.target.value as EdgeRelationshipType,
                })
              }
              className="w-full rounded-xl border border-surface-border bg-base px-2 py-1.5 text-xs text-copy-primary focus:border-brand/60 focus:outline-none disabled:opacity-50"
            >
              <option value="synchronous">Synchronous</option>
              <option value="asynchronous">Asynchronous</option>
              <option value="dependency">Dependency</option>
              <option value="event">Event</option>
              <option value="replication">Replication</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] text-copy-muted">
              Routing
            </label>
            <select
              value={routing}
              disabled={!canEdit}
              onChange={(e) =>
                onChange({ routing: e.target.value as EdgeConnectorRouting })
              }
              className="w-full rounded-xl border border-surface-border bg-base px-2 py-1.5 text-xs text-copy-primary focus:border-brand/60 focus:outline-none disabled:opacity-50"
            >
              <option value="smoothstep">Smooth-step</option>
              <option value="orthogonal">Orthogonal</option>
              <option value="curved">Curved</option>
              <option value="straight">Straight</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="mb-1 block text-[11px] text-copy-muted">
              Line Style
            </label>
            <select
              value={lineStyle}
              disabled={!canEdit}
              onChange={(e) =>
                onChange({ lineStyle: e.target.value as EdgeLineStyle })
              }
              className="w-full rounded-xl border border-surface-border bg-base px-2 py-1.5 text-xs text-copy-primary focus:border-brand/60 focus:outline-none disabled:opacity-50"
            >
              <option value="solid">Solid</option>
              <option value="dashed">Dashed</option>
              <option value="dotted">Dotted</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] text-copy-muted">
              Direction
            </label>
            <select
              value={direction}
              disabled={!canEdit}
              onChange={(e) =>
                onChange({ direction: e.target.value as EdgeDirection })
              }
              className="w-full rounded-xl border border-surface-border bg-base px-2 py-1.5 text-xs text-copy-primary focus:border-brand/60 focus:outline-none disabled:opacity-50"
            >
              <option value="forward">Forward →</option>
              <option value="backward">Backward ←</option>
              <option value="bidirectional">Bidirectional ↔</option>
              <option value="none">None —</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="mb-1 block text-[11px] text-copy-muted">
              Protocol
            </label>
            <select
              value={data.protocol ?? ""}
              disabled={!canEdit}
              onChange={(e) =>
                onChange({ protocol: e.target.value || undefined })
              }
              className="w-full rounded-xl border border-surface-border bg-base px-2 py-1.5 text-xs text-copy-primary focus:border-brand/60 focus:outline-none disabled:opacity-50"
            >
              <option value="">None</option>
              {EDGE_PROTOCOLS.map((proto) => (
                <option key={proto} value={proto}>
                  {proto}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] text-copy-muted">
              Data Format
            </label>
            <select
              value={data.dataFormat ?? ""}
              disabled={!canEdit}
              onChange={(e) =>
                onChange({ dataFormat: e.target.value || undefined })
              }
              className="w-full rounded-xl border border-surface-border bg-base px-2 py-1.5 text-xs text-copy-primary focus:border-brand/60 focus:outline-none disabled:opacity-50"
            >
              <option value="">None</option>
              {EDGE_DATA_FORMATS.map((fmt) => (
                <option key={fmt} value={fmt}>
                  {fmt}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-1.5">
            {EDGE_COLORS.map((c) => (
              <button
                key={c.label}
                type="button"
                disabled={!canEdit}
                title={c.label}
                aria-label={`Set edge color ${c.label}`}
                onClick={() => onChange({ strokeColor: c.value })}
                className={cn(
                  "h-4 w-4 rounded-full border border-surface-border transition-transform cursor-pointer disabled:opacity-50",
                  strokeColor === c.value && "scale-125 ring-2 ring-brand/60"
                )}
                style={{
                  backgroundColor:
                    c.value === "var(--text-secondary)" ? "#C0C0CC" : c.value,
                }}
              />
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <label className="text-[11px] text-copy-muted">Width</label>
            <input
              type="number"
              min={1}
              max={6}
              step={0.5}
              value={strokeWidth}
              disabled={!canEdit}
              onChange={(e) =>
                onChange({
                  strokeWidth: Math.min(6, Math.max(1, Number(e.target.value) || 1.5)),
                })
              }
              className="w-12 rounded-lg border border-surface-border bg-base px-1.5 py-0.5 text-center text-xs text-copy-primary focus:outline-none disabled:opacity-50"
            />
          </div>
        </div>

        <label className="flex items-center justify-between rounded-xl border border-surface-border bg-base/70 px-2.5 py-1.5 cursor-pointer">
          <span className="text-[11px] text-copy-secondary">
            Animate data flow
          </span>
          <input
            type="checkbox"
            checked={animated}
            disabled={!canEdit}
            onChange={(e) => onChange({ animated: e.target.checked })}
            className="h-3.5 w-3.5 accent-brand cursor-pointer"
          />
        </label>
      </div>
    </div>
  );
}
