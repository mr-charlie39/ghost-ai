"use client";

import * as React from "react";
import {
  Box,
  Circle,
  Cloud,
  Cylinder,
  Diamond,
  FileText,
  Folder,
  Hexagon,
  Layers,
  Plus,
  RectangleHorizontal,
  Search,
  Server,
  Shield,
  Square,
  Triangle,
  User,
  Workflow,
  X,
  type LucideIcon,
} from "lucide-react";
import {
  QUICK_DOCK_SHAPES,
  SHAPE_CATEGORIES,
  searchShapes,
  type ShapeCategory,
  type ShapeDefinition,
} from "@/lib/shape-registry";
import {
  SHAPE_DEFAULT_SIZES,
  SHAPE_DRAG_DATA_KEY,
  type NodeShape,
  type ShapeDragPayload,
} from "@/types/canvas";
import { cn } from "@/lib/utils";

export interface ShapePanelProps {
  onShapeDragStart?: (shape: NodeShape, position: { x: number; y: number }) => void;
  onShapeDragEnd?: () => void;
  canEdit?: boolean;
}

const SHAPE_ICONS: Record<NodeShape, LucideIcon> = {
  rectangle: Square,
  diamond: Diamond,
  circle: Circle,
  pill: RectangleHorizontal,
  cylinder: Cylinder,
  hexagon: Hexagon,
  parallelogram: Workflow,
  trapezoid: Layers,
  triangle: Triangle,
  shield: Shield,
  cloud: Cloud,
  document: FileText,
  folder: Folder,
  actor: User,
  subroutine: Box,
  "database-stack": Cylinder,
  ring: Circle,
  "server-rack": Server,
  "kubernetes-pod": Hexagon,
  "group-container": Square,
};

export function ShapePanel({
  onShapeDragStart,
  onShapeDragEnd,
  canEdit = true,
}: ShapePanelProps) {
  const transparentDragImageRef = React.useRef<HTMLDivElement | null>(null);
  const [isLibraryOpen, setIsLibraryOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [selectedCategory, setSelectedCategory] = React.useState<
    ShapeCategory | "All"
  >("All");

  const filteredShapes = React.useMemo(
    () => searchShapes(searchQuery, selectedCategory),
    [searchQuery, selectedCategory]
  );

  const handleDragStart = React.useCallback(
    (event: React.DragEvent<HTMLDivElement>, shape: NodeShape) => {
      if (!canEdit) {
        event.preventDefault();
        return;
      }
      const size = SHAPE_DEFAULT_SIZES[shape];
      const rect = event.currentTarget.getBoundingClientRect();
      const payload: ShapeDragPayload = {
        shape,
        width: size.width,
        height: size.height,
        offsetX: event.clientX - (rect.left + rect.width / 2),
        offsetY: event.clientY - (rect.top + rect.height / 2),
      };
      const serialized = JSON.stringify(payload);
      event.dataTransfer.setData(SHAPE_DRAG_DATA_KEY, serialized);
      event.dataTransfer.setData("text/plain", serialized);
      event.dataTransfer.effectAllowed = "copyMove";

      if (transparentDragImageRef.current) {
        event.dataTransfer.setDragImage(transparentDragImageRef.current, 0, 0);
      }

      onShapeDragStart?.(shape, { x: event.clientX, y: event.clientY });
    },
    [canEdit, onShapeDragStart]
  );

  if (!canEdit) {
    return null;
  }

  return (
    <>
      <div
        ref={transparentDragImageRef}
        aria-hidden="true"
        className="pointer-events-none fixed -left-[9999px] -top-[9999px] h-px w-px opacity-0"
      />

      {isLibraryOpen && (
        <div
          data-export-ignore="true"
          role="dialog"
          aria-label="Shape library"
          className="absolute bottom-20 left-1/2 z-20 w-[340px] max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-2xl border border-surface-border bg-surface/95 p-3 shadow-2xl backdrop-blur-md"
        >
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-copy-primary">
              Shape Library ({filteredShapes.length})
            </span>
            <button
              type="button"
              onClick={() => setIsLibraryOpen(false)}
              aria-label="Close shape library"
              className="rounded-lg p-1 text-copy-muted hover:bg-subtle hover:text-copy-primary cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="relative mb-2">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-copy-muted" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search 20 shapes..."
              aria-label="Search shapes"
              className="w-full rounded-xl border border-surface-border bg-base py-1.5 pl-8 pr-3 text-xs text-copy-primary placeholder:text-copy-faint focus:border-brand/60 focus:outline-none"
            />
          </div>

          <div className="mb-2.5 flex flex-wrap gap-1">
            {(["All", ...SHAPE_CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={cn(
                  "rounded-lg px-2 py-0.5 text-[10px] font-medium transition-colors cursor-pointer",
                  selectedCategory === cat
                    ? "bg-brand/15 text-brand border border-brand/30"
                    : "bg-base text-copy-muted border border-surface-border hover:text-copy-primary"
                )}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid max-h-56 grid-cols-3 gap-1.5 overflow-y-auto pr-0.5">
            {filteredShapes.map((item: ShapeDefinition) => {
              const Icon = SHAPE_ICONS[item.id] ?? Square;
              return (
                <div
                  key={item.id}
                  role="button"
                  tabIndex={0}
                  draggable
                  onDragStart={(event) => handleDragStart(event, item.id)}
                  onDragEnd={() => onShapeDragEnd?.()}
                  title={`${item.label} — ${item.description}`}
                  aria-label={`Drag ${item.label} shape`}
                  className="flex cursor-grab flex-col items-center gap-1 rounded-xl border border-surface-border bg-base/70 px-2 py-2 text-center transition-colors hover:border-brand/40 hover:bg-elevated active:cursor-grabbing select-none"
                >
                  <Icon
                    className="h-4 w-4 text-copy-secondary pointer-events-none"
                    strokeWidth={1.75}
                  />
                  <span className="w-full truncate text-[10px] font-medium text-copy-secondary">
                    {item.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div
        data-export-ignore="true"
        role="toolbar"
        aria-label="Shape palette"
        className={cn(
          "absolute bottom-5 left-1/2 z-10 -translate-x-1/2",
          "flex items-center gap-1 rounded-full border border-surface-border",
          "bg-surface/90 px-2.5 py-1.5 shadow-xl backdrop-blur-md"
        )}
      >
        {QUICK_DOCK_SHAPES.map(({ id: shape, label }) => {
          const Icon = SHAPE_ICONS[shape] ?? Square;
          return (
            <div
              key={shape}
              role="button"
              tabIndex={0}
              draggable
              onDragStart={(event) => handleDragStart(event, shape)}
              onDragEnd={() => onShapeDragEnd?.()}
              title={`Drag ${label}`}
              aria-label={`Drag ${label} shape`}
              className={cn(
                "flex h-9 w-9 cursor-grab items-center justify-center rounded-full",
                "text-copy-secondary transition-colors select-none",
                "hover:bg-surface-elevated hover:text-copy-primary",
                "active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50"
              )}
            >
              <Icon className="h-5 w-5 pointer-events-none" strokeWidth={1.75} />
            </div>
          );
        })}

        <div className="mx-0.5 h-5 w-px bg-surface-border" aria-hidden="true" />

        <button
          type="button"
          onClick={() => setIsLibraryOpen((prev) => !prev)}
          aria-expanded={isLibraryOpen}
          aria-label="Open full shape library"
          title="More shapes (20)"
          className={cn(
            "flex h-9 items-center gap-1 rounded-full px-2.5 text-xs font-medium transition-colors cursor-pointer",
            isLibraryOpen
              ? "bg-brand/15 text-brand"
              : "text-copy-secondary hover:bg-surface-elevated hover:text-copy-primary"
          )}
        >
          <Plus
            className={cn(
              "h-4 w-4 transition-transform",
              isLibraryOpen && "rotate-45"
            )}
          />
          <span className="hidden sm:inline">Shapes</span>
        </button>
      </div>
    </>
  );
}
