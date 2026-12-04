"use client";

import * as React from "react";
import {
  Eye,
  EyeOff,
  Layers,
  Lock,
  Plus,
  Trash2,
  Unlock,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { CanvasLayer } from "@/types/canvas";

export interface LayersPanelProps {
  isOpen: boolean;
  onClose: () => void;
  layers: CanvasLayer[];
  canEdit: boolean;
  onCreateLayer: (name: string) => void;
  onToggleVisibility: (layerId: string) => void;
  onToggleLock: (layerId: string) => void;
  onDeleteLayer: (layerId: string) => void;
  onSelectLayerNodes: (layerId: string) => void;
}

export function LayersPanel({
  isOpen,
  onClose,
  layers,
  canEdit,
  onCreateLayer,
  onToggleVisibility,
  onToggleLock,
  onDeleteLayer,
  onSelectLayerNodes,
}: LayersPanelProps) {
  const [newName, setNewName] = React.useState("");

  if (!isOpen) return null;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    onCreateLayer(trimmed);
    setNewName("");
  };

  return (
    <div
      data-export-ignore="true"
      role="dialog"
      aria-label="Layers panel"
      onPointerDown={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      className="absolute top-16 left-5 z-20 w-64 rounded-2xl border border-surface-border bg-surface/95 p-3 text-xs text-copy-primary shadow-2xl backdrop-blur-md"
    >
      <div className="mb-2.5 flex items-center justify-between border-b border-surface-border pb-2">
        <div className="flex items-center gap-1.5 font-semibold">
          <Layers className="h-3.5 w-3.5 text-brand" />
          <span>Layers ({layers.length})</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close layers panel"
          className="rounded-lg p-1 text-copy-muted hover:bg-subtle hover:text-copy-primary cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {canEdit && (
        <form onSubmit={handleAdd} className="mb-2.5 flex gap-1.5">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="New layer..."
            aria-label="New layer name"
            className="min-w-0 flex-1 rounded-xl border border-surface-border bg-base px-2.5 py-1 text-xs text-copy-primary placeholder:text-copy-faint focus:border-brand/60 focus:outline-none"
          />
          <button
            type="submit"
            disabled={!newName.trim()}
            aria-label="Add layer"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-brand/15 text-brand hover:bg-brand/25 disabled:opacity-40 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </form>
      )}

      <div className="max-h-56 space-y-1 overflow-y-auto">
        {layers.map((layer) => (
          <div
            key={layer.id}
            className="flex items-center justify-between gap-1 rounded-xl border border-surface-border bg-base/70 px-2 py-1.5"
          >
            <button
              type="button"
              onClick={() => onSelectLayerNodes(layer.id)}
              className="min-w-0 flex-1 truncate text-left text-xs font-medium text-copy-primary hover:text-brand cursor-pointer"
              title="Select all nodes in layer"
            >
              {layer.name}
            </button>

            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => onToggleVisibility(layer.id)}
                aria-label={layer.visible ? "Hide layer" : "Show layer"}
                title={layer.visible ? "Hide layer" : "Show layer"}
                className={cn(
                  "rounded p-1 text-copy-muted hover:bg-elevated hover:text-copy-primary cursor-pointer",
                  !layer.visible && "text-copy-faint"
                )}
              >
                {layer.visible ? (
                  <Eye className="h-3.5 w-3.5" />
                ) : (
                  <EyeOff className="h-3.5 w-3.5" />
                )}
              </button>

              {canEdit && (
                <>
                  <button
                    type="button"
                    onClick={() => onToggleLock(layer.id)}
                    aria-label={layer.locked ? "Unlock layer" : "Lock layer"}
                    title={layer.locked ? "Unlock layer" : "Lock layer"}
                    className={cn(
                      "rounded p-1 text-copy-muted hover:bg-elevated hover:text-copy-primary cursor-pointer",
                      layer.locked && "text-brand"
                    )}
                  >
                    {layer.locked ? (
                      <Lock className="h-3.5 w-3.5" />
                    ) : (
                      <Unlock className="h-3.5 w-3.5" />
                    )}
                  </button>

                  {layer.id !== "default" && (
                    <button
                      type="button"
                      onClick={() => onDeleteLayer(layer.id)}
                      aria-label={`Delete ${layer.name}`}
                      title="Delete layer"
                      className="rounded p-1 text-copy-muted hover:bg-state-error/15 hover:text-state-error cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
