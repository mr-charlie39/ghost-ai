"use client";

import * as React from "react";
import type { NodeShape } from "@/types/canvas";

export interface ShapeVisualProps {
  shape: NodeShape;
  width: number;
  height: number;
  fillColor: string;
  strokeColor: string;
  strokeWidth?: number;
}

export const ShapeVisual = React.memo(function ShapeVisual({
  shape,
  width,
  height,
  fillColor,
  strokeColor,
  strokeWidth = 1.5,
}: ShapeVisualProps) {
  const pad = strokeWidth;
  const w = Math.max(width - pad * 2, 4);
  const h = Math.max(height - pad * 2, 4);

  switch (shape) {
    case "diamond": {
      const cx = width / 2;
      const cy = height / 2;
      const points = `${cx},${pad} ${width - pad},${cy} ${cx},${height - pad} ${pad},${cy}`;
      return (
        <svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="none"
          className="pointer-events-none block h-full w-full overflow-visible"
          aria-hidden="true"
        >
          <polygon
            points={points}
            fill={fillColor}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      );
    }

    case "circle":
    case "pill": {
      return (
        <div
          aria-hidden="true"
          className="pointer-events-none h-full w-full rounded-full border transition-colors"
          style={{
            backgroundColor: fillColor,
            borderColor: strokeColor,
            borderWidth: strokeWidth,
          }}
        />
      );
    }

    case "cylinder": {
      const ry = Math.min(14, h * 0.16);
      const rx = w / 2;
      const cx = width / 2;
      const topY = pad + ry;
      const bottomY = height - pad - ry;
      const bodyPath = [
        `M ${pad} ${topY}`,
        `L ${pad} ${bottomY}`,
        `A ${rx} ${ry} 0 0 0 ${width - pad} ${bottomY}`,
        `L ${width - pad} ${topY}`,
        `Z`,
      ].join(" ");
      return (
        <svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="none"
          className="pointer-events-none block h-full w-full overflow-visible"
          aria-hidden="true"
        >
          <path
            d={bodyPath}
            fill={fillColor}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
          <ellipse
            cx={cx}
            cy={topY}
            rx={rx}
            ry={ry}
            fill={fillColor}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      );
    }

    case "database-stack": {
      const ry = Math.min(12, h * 0.12);
      const rx = w / 2;
      const cx = width / 2;
      const topY = pad + ry;
      const bottomY = height - pad - ry;
      const mid1Y = topY + (bottomY - topY) * 0.33;
      const mid2Y = topY + (bottomY - topY) * 0.66;
      const bodyPath = [
        `M ${pad} ${topY}`,
        `L ${pad} ${bottomY}`,
        `A ${rx} ${ry} 0 0 0 ${width - pad} ${bottomY}`,
        `L ${width - pad} ${topY}`,
        `Z`,
      ].join(" ");
      const band1 = `M ${pad} ${mid1Y} A ${rx} ${ry} 0 0 0 ${width - pad} ${mid1Y}`;
      const band2 = `M ${pad} ${mid2Y} A ${rx} ${ry} 0 0 0 ${width - pad} ${mid2Y}`;
      return (
        <svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="none"
          className="pointer-events-none block h-full w-full overflow-visible"
          aria-hidden="true"
        >
          <path
            d={bodyPath}
            fill={fillColor}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={band1}
            fill="none"
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={band2}
            fill="none"
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            vectorEffect="non-scaling-stroke"
          />
          <ellipse
            cx={cx}
            cy={topY}
            rx={rx}
            ry={ry}
            fill={fillColor}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      );
    }

    case "hexagon": {
      const inset = Math.min(width * 0.22, 28);
      const cy = height / 2;
      const points = [
        `${pad + inset},${pad}`,
        `${width - pad - inset},${pad}`,
        `${width - pad},${cy}`,
        `${width - pad - inset},${height - pad}`,
        `${pad + inset},${height - pad}`,
        `${pad},${cy}`,
      ].join(" ");
      return (
        <svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="none"
          className="pointer-events-none block h-full w-full overflow-visible"
          aria-hidden="true"
        >
          <polygon
            points={points}
            fill={fillColor}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      );
    }

    case "parallelogram": {
      const skew = Math.min(w * 0.18, 26);
      const points = [
        `${pad + skew},${pad}`,
        `${width - pad},${pad}`,
        `${width - pad - skew},${height - pad}`,
        `${pad},${height - pad}`,
      ].join(" ");
      return (
        <svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="none"
          className="pointer-events-none block h-full w-full overflow-visible"
          aria-hidden="true"
        >
          <polygon
            points={points}
            fill={fillColor}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      );
    }

    case "trapezoid": {
      const inset = Math.min(w * 0.16, 24);
      const points = [
        `${pad + inset},${pad}`,
        `${width - pad - inset},${pad}`,
        `${width - pad},${height - pad}`,
        `${pad},${height - pad}`,
      ].join(" ");
      return (
        <svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="none"
          className="pointer-events-none block h-full w-full overflow-visible"
          aria-hidden="true"
        >
          <polygon
            points={points}
            fill={fillColor}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      );
    }

    case "triangle": {
      const cx = width / 2;
      const points = `${cx},${pad} ${width - pad},${height - pad} ${pad},${height - pad}`;
      return (
        <svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="none"
          className="pointer-events-none block h-full w-full overflow-visible"
          aria-hidden="true"
        >
          <polygon
            points={points}
            fill={fillColor}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      );
    }

    case "shield": {
      const cx = width / 2;
      const topShoulder = pad + h * 0.14;
      const midY = pad + h * 0.56;
      const d = [
        `M ${cx} ${pad}`,
        `L ${width - pad} ${topShoulder}`,
        `L ${width - pad} ${midY}`,
        `Q ${width - pad} ${height - pad * 3} ${cx} ${height - pad}`,
        `Q ${pad} ${height - pad * 3} ${pad} ${midY}`,
        `L ${pad} ${topShoulder}`,
        `Z`,
      ].join(" ");
      return (
        <svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="none"
          className="pointer-events-none block h-full w-full overflow-visible"
          aria-hidden="true"
        >
          <path
            d={d}
            fill={fillColor}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      );
    }

    case "cloud": {
      const d = [
        `M ${pad + w * 0.24} ${height - pad}`,
        `L ${pad + w * 0.78} ${height - pad}`,
        `C ${width - pad} ${height - pad} ${width - pad} ${pad + h * 0.44} ${pad + w * 0.8} ${pad + h * 0.42}`,
        `C ${pad + w * 0.78} ${pad + h * 0.12} ${pad + w * 0.48} ${pad} ${pad + w * 0.36} ${pad + h * 0.18}`,
        `C ${pad + w * 0.22} ${pad + h * 0.08} ${pad + w * 0.06} ${pad + h * 0.26} ${pad + w * 0.12} ${pad + h * 0.46}`,
        `C ${pad} ${pad + h * 0.54} ${pad} ${height - pad} ${pad + w * 0.24} ${height - pad}`,
        `Z`,
      ].join(" ");
      return (
        <svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="none"
          className="pointer-events-none block h-full w-full overflow-visible"
          aria-hidden="true"
        >
          <path
            d={d}
            fill={fillColor}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      );
    }

    case "document": {
      const wave = Math.min(14, h * 0.14);
      const d = [
        `M ${pad} ${pad}`,
        `L ${width - pad} ${pad}`,
        `L ${width - pad} ${height - pad - wave}`,
        `Q ${pad + w * 0.75} ${height - pad - wave * 2} ${pad + w * 0.5} ${height - pad - wave}`,
        `Q ${pad + w * 0.25} ${height - pad} ${pad} ${height - pad - wave}`,
        `Z`,
      ].join(" ");
      return (
        <svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="none"
          className="pointer-events-none block h-full w-full overflow-visible"
          aria-hidden="true"
        >
          <path
            d={d}
            fill={fillColor}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      );
    }

    case "folder": {
      const tabW = Math.min(w * 0.42, 68);
      const tabH = Math.min(h * 0.18, 18);
      const d = [
        `M ${pad} ${pad}`,
        `L ${pad + tabW} ${pad}`,
        `L ${pad + tabW + 10} ${pad + tabH}`,
        `L ${width - pad} ${pad + tabH}`,
        `L ${width - pad} ${height - pad}`,
        `L ${pad} ${height - pad}`,
        `Z`,
      ].join(" ");
      return (
        <svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="none"
          className="pointer-events-none block h-full w-full overflow-visible"
          aria-hidden="true"
        >
          <path
            d={d}
            fill={fillColor}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      );
    }

    case "actor": {
      const cx = width / 2;
      const headR = Math.min(w, h) * 0.14;
      const headCy = pad + headR + 4;
      const shoulderY = headCy + headR + 10;
      const hipY = pad + h * 0.62;
      const armSpan = w * 0.3;
      const legSpan = w * 0.24;
      return (
        <svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="none"
          className="pointer-events-none block h-full w-full overflow-visible"
          aria-hidden="true"
        >
          <rect
            x={pad}
            y={pad}
            width={w}
            height={h}
            rx={12}
            fill={fillColor}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            vectorEffect="non-scaling-stroke"
          />
          <circle
            cx={cx}
            cy={headCy}
            r={headR}
            fill="none"
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={`M ${cx} ${headCy + headR} L ${cx} ${hipY} M ${cx - armSpan} ${shoulderY} L ${cx + armSpan} ${shoulderY} M ${cx} ${hipY} L ${cx - legSpan} ${height - pad - 8} M ${cx} ${hipY} L ${cx + legSpan} ${height - pad - 8}`}
            fill="none"
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      );
    }

    case "subroutine": {
      const bar = Math.min(w * 0.1, 14);
      return (
        <svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="none"
          className="pointer-events-none block h-full w-full overflow-visible"
          aria-hidden="true"
        >
          <rect
            x={pad}
            y={pad}
            width={w}
            height={h}
            rx={8}
            fill={fillColor}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            vectorEffect="non-scaling-stroke"
          />
          <line
            x1={pad + bar}
            y1={pad}
            x2={pad + bar}
            y2={height - pad}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            vectorEffect="non-scaling-stroke"
          />
          <line
            x1={width - pad - bar}
            y1={pad}
            x2={width - pad - bar}
            y2={height - pad}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      );
    }

    case "ring": {
      const cx = width / 2;
      const cy = height / 2;
      const outerR = Math.min(w, h) / 2;
      const innerR = outerR * 0.56;
      return (
        <svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="none"
          className="pointer-events-none block h-full w-full overflow-visible"
          aria-hidden="true"
        >
          <circle
            cx={cx}
            cy={cy}
            r={outerR}
            fill={fillColor}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            vectorEffect="non-scaling-stroke"
          />
          <circle
            cx={cx}
            cy={cy}
            r={innerR}
            fill="none"
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeDasharray="4 3"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      );
    }

    case "server-rack": {
      const slot1Y = pad + h * 0.33;
      const slot2Y = pad + h * 0.66;
      return (
        <svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="none"
          className="pointer-events-none block h-full w-full overflow-visible"
          aria-hidden="true"
        >
          <rect
            x={pad}
            y={pad}
            width={w}
            height={h}
            rx={10}
            fill={fillColor}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            vectorEffect="non-scaling-stroke"
          />
          <line
            x1={pad}
            y1={slot1Y}
            x2={width - pad}
            y2={slot1Y}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            vectorEffect="non-scaling-stroke"
          />
          <line
            x1={pad}
            y1={slot2Y}
            x2={width - pad}
            y2={slot2Y}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      );
    }

    case "kubernetes-pod": {
      const cx = width / 2;
      const cy = height / 2;
      const rx = w * 0.48;
      const ry = h * 0.48;
      const points = Array.from({ length: 7 }, (_, i) => {
        const angle = -Math.PI / 2 + (i * 2 * Math.PI) / 7;
        return `${cx + rx * Math.cos(angle)},${cy + ry * Math.sin(angle)}`;
      }).join(" ");
      return (
        <svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="none"
          className="pointer-events-none block h-full w-full overflow-visible"
          aria-hidden="true"
        >
          <polygon
            points={points}
            fill={fillColor}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      );
    }

    case "group-container": {
      return (
        <div
          aria-hidden="true"
          className="pointer-events-none h-full w-full rounded-2xl border border-dashed transition-colors"
          style={{
            backgroundColor: `${fillColor}88`,
            borderColor: strokeColor,
            borderWidth: strokeWidth,
          }}
        />
      );
    }

    case "rectangle":
    default: {
      return (
        <div
          aria-hidden="true"
          className="pointer-events-none h-full w-full rounded-xl border transition-colors"
          style={{
            backgroundColor: fillColor,
            borderColor: strokeColor,
            borderWidth: strokeWidth,
          }}
        />
      );
    }
  }
});
