"use client";

import * as React from "react";
import { useViewport } from "@xyflow/react";

export interface CanvasRulersProps {
  visible: boolean;
}

const TICK_COUNT = 24;

export function CanvasRulers({ visible }: CanvasRulersProps) {
  const { x, y, zoom } = useViewport();

  if (!visible) return null;

  const step = zoom >= 1.5 ? 50 : zoom >= 0.75 ? 100 : 200;
  const startX = Math.floor(-x / zoom / step) * step;
  const startY = Math.floor(-y / zoom / step) * step;

  return (
    <div
      data-export-ignore="true"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-10 overflow-hidden select-none"
    >
      {/* Top ruler */}
      <div className="absolute top-0 right-0 left-5 h-5 border-b border-surface-border bg-surface/80 backdrop-blur-xs">
        {Array.from({ length: TICK_COUNT }, (_, idx) => {
          const val = startX + idx * step;
          const left = val * zoom + x - 20;
          if (left < -40 || left > 3000) return null;
          return (
            <div
              key={`rx-${val}`}
              style={{ left }}
              className="absolute top-0 bottom-0 border-l border-border-subtle pl-1 font-mono text-[9px] leading-5 text-copy-faint"
            >
              {val}
            </div>
          );
        })}
      </div>

      {/* Left ruler */}
      <div className="absolute top-5 bottom-0 left-0 w-5 border-r border-surface-border bg-surface/80 backdrop-blur-xs">
        {Array.from({ length: TICK_COUNT }, (_, idx) => {
          const val = startY + idx * step;
          const top = val * zoom + y - 20;
          if (top < -40 || top > 2000) return null;
          return (
            <div
              key={`ry-${val}`}
              style={{ top }}
              className="absolute right-0 left-0 border-t border-border-subtle pt-0.5 font-mono text-[9px] text-copy-faint [writing-mode:vertical-rl]"
            >
              {val}
            </div>
          );
        })}
      </div>

      {/* Corner box */}
      <div className="absolute top-0 left-0 h-5 w-5 border-r border-b border-surface-border bg-surface/90" />
    </div>
  );
}
