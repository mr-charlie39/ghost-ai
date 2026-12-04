"use client";

import * as React from "react";
import { useViewport } from "@xyflow/react";

export interface AlignmentGuidesProps {
  xLines: number[];
  yLines: number[];
}

export function AlignmentGuides({ xLines, yLines }: AlignmentGuidesProps) {
  const { x, y, zoom } = useViewport();

  if (xLines.length === 0 && yLines.length === 0) {
    return null;
  }

  return (
    <svg
      data-export-ignore="true"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-10 h-full w-full overflow-visible"
    >
      {xLines.map((lineX) => {
        const screenX = lineX * zoom + x;
        return (
          <line
            key={`x-${lineX}`}
            x1={screenX}
            y1={0}
            x2={screenX}
            y2="100%"
            stroke="var(--accent-primary)"
            strokeWidth={1}
            strokeDasharray="4 4"
            opacity={0.8}
          />
        );
      })}
      {yLines.map((lineY) => {
        const screenY = lineY * zoom + y;
        return (
          <line
            key={`y-${lineY}`}
            x1={0}
            y1={screenY}
            x2="100%"
            y2={screenY}
            stroke="var(--accent-primary)"
            strokeWidth={1}
            strokeDasharray="4 4"
            opacity={0.8}
          />
        );
      })}
    </svg>
  );
}
