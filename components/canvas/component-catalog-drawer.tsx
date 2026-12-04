"use client";

import * as React from "react";
import { Boxes, Plus, Search, X } from "lucide-react";
import {
  COMPONENT_CATEGORIES,
  searchComponentCatalog,
  type CatalogComponent,
  type ComponentCategory,
} from "@/lib/component-catalog";
import {
  SHAPE_DEFAULT_SIZES,
  SHAPE_DRAG_DATA_KEY,
  type ShapeDragPayload,
} from "@/types/canvas";
import { cn } from "@/lib/utils";

export interface ComponentCatalogDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  canEdit: boolean;
  onInsertComponent: (component: CatalogComponent) => void;
}

export function ComponentCatalogDrawer({
  isOpen,
  onClose,
  canEdit,
  onInsertComponent,
}: ComponentCatalogDrawerProps) {
  const [query, setQuery] = React.useState("");
  const [category, setCategory] = React.useState<ComponentCategory | "All">(
    "All"
  );

  const results = React.useMemo(
    () => searchComponentCatalog(query, category),
    [query, category]
  );

  if (!isOpen) return null;

  const handleDragStart = (
    event: React.DragEvent<HTMLDivElement>,
    comp: CatalogComponent
  ) => {
    if (!canEdit) {
      event.preventDefault();
      return;
    }
    const size = SHAPE_DEFAULT_SIZES[comp.defaultShape];
    const payload: ShapeDragPayload = {
      shape: comp.defaultShape,
      width: size.width,
      height: size.height,
      componentId: comp.id,
      label: comp.name,
      color: comp.defaultColor,
      textColor: comp.defaultTextColor,
    };
    const serialized = JSON.stringify(payload);
    event.dataTransfer.setData(SHAPE_DRAG_DATA_KEY, serialized);
    event.dataTransfer.setData("text/plain", serialized);
    event.dataTransfer.effectAllowed = "copyMove";
  };

  return (
    <div
      data-export-ignore="true"
      role="dialog"
      aria-label="Technology component catalog"
      onPointerDown={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      className="absolute top-16 left-5 z-20 flex max-h-[72vh] w-80 flex-col rounded-2xl border border-surface-border bg-surface/95 p-3 text-xs text-copy-primary shadow-2xl backdrop-blur-md"
    >
      <div className="mb-2.5 flex items-center justify-between border-b border-surface-border pb-2">
        <div className="flex items-center gap-1.5 font-semibold">
          <Boxes className="h-3.5 w-3.5 text-brand" />
          <span>Component Catalog ({results.length})</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close component catalog"
          className="rounded-lg p-1 text-copy-muted hover:bg-subtle hover:text-copy-primary cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="relative mb-2">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-copy-muted" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search PostgreSQL, Kafka, K8s..."
          aria-label="Search technology components"
          className="w-full rounded-xl border border-surface-border bg-base py-1.5 pl-8 pr-3 text-xs text-copy-primary placeholder:text-copy-faint focus:border-brand/60 focus:outline-none"
        />
      </div>

      <select
        value={category}
        onChange={(e) =>
          setCategory(e.target.value as ComponentCategory | "All")
        }
        aria-label="Filter component category"
        className="mb-2.5 w-full rounded-xl border border-surface-border bg-base px-2.5 py-1.5 text-xs text-copy-primary focus:border-brand/60 focus:outline-none"
      >
        <option value="All">All Categories (15)</option>
        {COMPONENT_CATEGORIES.map((cat) => (
          <option key={cat} value={cat}>
            {cat}
          </option>
        ))}
      </select>

      <div className="flex-1 space-y-1.5 overflow-y-auto pr-0.5">
        {results.map((comp) => (
          <div
            key={comp.id}
            draggable={canEdit}
            onDragStart={(e) => handleDragStart(e, comp)}
            className={cn(
              "flex items-center justify-between gap-2 rounded-xl border border-surface-border bg-base/75 px-2.5 py-2 transition-colors",
              canEdit && "cursor-grab hover:border-brand/40 hover:bg-elevated active:cursor-grabbing"
            )}
          >
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: comp.defaultTextColor }}
                />
                <span className="truncate font-semibold text-copy-primary">
                  {comp.name}
                </span>
              </div>
              <p className="mt-0.5 truncate text-[10px] text-copy-muted">
                {comp.category} · {comp.description}
              </p>
            </div>

            {canEdit && (
              <button
                type="button"
                onClick={() => onInsertComponent(comp)}
                title={`Add ${comp.name}`}
                aria-label={`Add ${comp.name} to canvas`}
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-surface-border bg-surface text-copy-secondary hover:border-brand/50 hover:text-brand cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
