"use client";

import * as React from "react";
import type { ArchitectureViewKind } from "@/types/canvas";

export const ARCHITECTURE_VIEWS: ReadonlyArray<{
  kind: ArchitectureViewKind;
  label: string;
}> = [
  { kind: "system-architecture", label: "System Architecture" },
  { kind: "c4-context", label: "C4 System Context" },
  { kind: "c4-container", label: "C4 Container" },
  { kind: "c4-component", label: "C4 Component" },
  { kind: "deployment", label: "Deployment" },
  { kind: "network-topology", label: "Network Topology" },
  { kind: "data-flow", label: "Data Flow" },
  { kind: "uml-component", label: "UML Component" },
  { kind: "uml-deployment", label: "UML Deployment" },
  { kind: "sequence", label: "Sequence Diagram" },
  { kind: "event-flow", label: "Event Flow" },
  { kind: "cicd-pipeline", label: "CI/CD Pipeline" },
] as const;

export interface ViewSelectorProps {
  activeView: ArchitectureViewKind;
  onChange: (view: ArchitectureViewKind) => void;
}

export function ViewSelector({ activeView, onChange }: ViewSelectorProps) {
  return (
    <select
      value={activeView}
      onChange={(e) => onChange(e.target.value as ArchitectureViewKind)}
      aria-label="Architecture view"
      title="Switch architecture view"
      className="rounded-xl border border-surface-border bg-surface/90 px-2.5 py-1 text-[11px] font-medium text-copy-secondary shadow-sm backdrop-blur-md hover:text-copy-primary focus:border-brand/60 focus:outline-none cursor-pointer"
    >
      {ARCHITECTURE_VIEWS.map((v) => (
        <option key={v.kind} value={v.kind}>
          {v.label}
        </option>
      ))}
    </select>
  );
}
