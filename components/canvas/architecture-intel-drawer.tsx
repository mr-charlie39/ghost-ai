"use client";

import * as React from "react";
import {
  Activity,
  AlertTriangle,
  Cpu,
  Flame,
  ShieldAlert,
  X,
} from "lucide-react";
import { computeBlastRadius } from "@/lib/architecture-intel/blast-radius";
import { estimateArchitectureCapacity } from "@/lib/architecture-intel/capacity";
import { runDeterministicLint } from "@/lib/architecture-intel/linter";
import {
  simulateFailureScenario,
  type FailureScenarioId,
} from "@/lib/architecture-intel/simulator";
import { analyzeStrideThreats } from "@/lib/architecture-intel/stride";
import { cn } from "@/lib/utils";
import type { CanvasEdge, CanvasNode } from "@/types/canvas";

type IntelTab = "lint" | "stride" | "blast" | "simulator" | "capacity";

export interface ArchitectureIntelDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  nodes: readonly CanvasNode[];
  edges: readonly CanvasEdge[];
  selectedNodeId: string | null;
  onHighlightNodes: (nodeIds: string[]) => void;
}

const SCENARIOS: Array<{ id: FailureScenarioId; label: string }> = [
  { id: "database-unavailable", label: "Database Unavailable" },
  { id: "cache-unavailable", label: "Redis / Cache Unavailable" },
  { id: "queue-backlog", label: "Queue Backlog" },
  { id: "api-gateway-failure", label: "API Gateway Failure" },
  { id: "network-partition", label: "Network Partition" },
  { id: "high-traffic", label: "High Traffic Spike" },
  { id: "storage-exhaustion", label: "Storage Exhaustion" },
  { id: "service-instance-failure", label: "Service Instance Failure" },
];

export function ArchitectureIntelDrawer({
  isOpen,
  onClose,
  nodes,
  edges,
  selectedNodeId,
  onHighlightNodes,
}: ArchitectureIntelDrawerProps) {
  const [tab, setTab] = React.useState<IntelTab>("lint");
  const [scenario, setScenario] = React.useState<FailureScenarioId>(
    "database-unavailable"
  );
  const [rps, setRps] = React.useState(500);
  const [dbStorageGb, setDbStorageGb] = React.useState(100);
  const [multiRegion, setMultiRegion] = React.useState(false);

  const lintFindings = React.useMemo(
    () => (isOpen ? runDeterministicLint(nodes, edges) : []),
    [edges, isOpen, nodes]
  );

  const strideThreats = React.useMemo(
    () => (isOpen ? analyzeStrideThreats(nodes, edges) : []),
    [edges, isOpen, nodes]
  );

  const blastResult = React.useMemo(() => {
    if (!isOpen || !selectedNodeId) return null;
    return computeBlastRadius(selectedNodeId, nodes, edges);
  }, [edges, isOpen, nodes, selectedNodeId]);

  const simResult = React.useMemo(
    () => (isOpen ? simulateFailureScenario(scenario, nodes, edges) : null),
    [edges, isOpen, nodes, scenario]
  );

  const capacity = React.useMemo(
    () =>
      estimateArchitectureCapacity({
        rps,
        concurrentUsers: rps * 4,
        avgPayloadKb: 12,
        dbStorageGb,
        monthlyGrowthPercent: 5,
        availabilityTarget: "99.9%",
        multiRegion,
      }),
    [dbStorageGb, multiRegion, rps]
  );

  if (!isOpen) return null;

  return (
    <div
      data-export-ignore="true"
      role="dialog"
      aria-label="Architecture intelligence"
      onPointerDown={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      className="absolute top-16 left-5 z-20 flex max-h-[75vh] w-96 max-w-[calc(100vw-2rem)] flex-col rounded-2xl border border-surface-border bg-surface/95 p-3 text-xs text-copy-primary shadow-2xl backdrop-blur-md"
    >
      <div className="mb-2.5 flex items-center justify-between border-b border-surface-border pb-2">
        <div className="flex items-center gap-1.5 font-semibold">
          <Activity className="h-3.5 w-3.5 text-brand" />
          <span>Architecture Intelligence</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close architecture intelligence"
          className="rounded-lg p-1 text-copy-muted hover:bg-subtle hover:text-copy-primary cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="mb-2.5 grid grid-cols-5 gap-1 rounded-xl border border-surface-border bg-base p-1">
        {(
          [
            { id: "lint", label: "Lint" },
            { id: "stride", label: "STRIDE" },
            { id: "blast", label: "Blast" },
            { id: "simulator", label: "Play" },
            { id: "capacity", label: "Cost" },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={cn(
              "rounded-lg py-1 text-[11px] font-medium transition-colors cursor-pointer",
              tab === item.id
                ? "bg-brand/15 text-brand"
                : "text-copy-muted hover:text-copy-primary"
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="flex-1 space-y-2 overflow-y-auto pr-0.5">
        {tab === "lint" && (
          <>
            {lintFindings.length === 0 ? (
              <p className="rounded-xl border border-surface-border bg-base/70 p-3 text-copy-muted">
                No deterministic rule violations detected.
              </p>
            ) : (
              lintFindings.map((f) => (
                <button
                  key={f.ruleId}
                  type="button"
                  onClick={() => onHighlightNodes(f.affectedNodeIds)}
                  className="w-full rounded-xl border border-surface-border bg-base/80 p-2.5 text-left hover:border-brand/40 cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 font-semibold text-copy-primary">
                      <AlertTriangle className="h-3.5 w-3.5 text-state-warning" />
                      {f.title}
                    </span>
                    <span className="rounded bg-elevated px-1.5 py-0.5 font-mono text-[9px] text-brand">
                      Deterministic Rule
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-copy-muted">
                    {f.description}
                  </p>
                  <p className="mt-1 text-[10px] text-copy-secondary">
                    Fix: {f.remediation}
                  </p>
                </button>
              ))
            )}
          </>
        )}

        {tab === "stride" && (
          <>
            <p className="text-[10px] text-copy-faint">
              Architectural threat assessment (not a penetration test).
            </p>
            {strideThreats.length === 0 ? (
              <p className="rounded-xl border border-surface-border bg-base/70 p-3 text-copy-muted">
                No STRIDE findings triggered on the current graph.
              </p>
            ) : (
              strideThreats.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onHighlightNodes(t.affectedNodeIds)}
                  className="w-full rounded-xl border border-surface-border bg-base/80 p-2.5 text-left hover:border-brand/40 cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 font-semibold">
                      <ShieldAlert className="h-3.5 w-3.5 text-state-error" />
                      {t.category}
                    </span>
                    <span className="rounded bg-elevated px-1.5 py-0.5 font-mono text-[9px] uppercase text-state-warning">
                      {t.severity}
                    </span>
                  </div>
                  <p className="mt-1 font-medium text-copy-primary">{t.title}</p>
                  <p className="mt-0.5 text-[11px] text-copy-muted">{t.evidence}</p>
                  <p className="mt-1 text-[10px] text-copy-secondary">
                    Mitigation: {t.mitigation}
                  </p>
                </button>
              ))
            )}
          </>
        )}

        {tab === "blast" && (
          <>
            {!blastResult ? (
              <p className="rounded-xl border border-surface-border bg-base/70 p-3 text-copy-muted">
                Select a node on the canvas to compute its upstream &amp; downstream blast radius.
              </p>
            ) : (
              <div className="space-y-2 rounded-xl border border-surface-border bg-base/80 p-3">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">
                    Origin: {blastResult.originNodeId}
                  </span>
                  <button
                    type="button"
                    onClick={() => onHighlightNodes(blastResult.affectedNodeIds)}
                    className="rounded-lg bg-brand/15 px-2 py-0.5 text-[11px] font-medium text-brand hover:bg-brand/25 cursor-pointer"
                  >
                    Highlight ({blastResult.affectedNodeIds.length})
                  </button>
                </div>
                <p className="text-[11px] text-copy-secondary">
                  Upstream callers: {blastResult.upstreamCallers.length}
                </p>
                <p className="text-[11px] text-copy-secondary">
                  Direct downstream: {blastResult.directDownstream.length}
                </p>
                <p className="text-[11px] text-copy-secondary">
                  Transitive downstream: {blastResult.transitiveDownstream.length}
                </p>
              </div>
            )}
          </>
        )}

        {tab === "simulator" && simResult && (
          <div className="space-y-2">
            <select
              value={scenario}
              onChange={(e) => setScenario(e.target.value as FailureScenarioId)}
              aria-label="Failure scenario"
              className="w-full rounded-xl border border-surface-border bg-base px-2.5 py-1.5 text-xs text-copy-primary focus:outline-none"
            >
              {SCENARIOS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>

            <div className="rounded-xl border border-surface-border bg-base/80 p-3 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-semibold">
                  <Flame className="h-3.5 w-3.5 text-state-warning" />
                  {simResult.degradationLevel.toUpperCase()}
                </span>
                <span className="font-mono text-[9px] text-copy-faint">
                  {simResult.disclaimer}
                </span>
              </div>
              <p className="text-[11px] text-copy-secondary">
                {simResult.summary}
              </p>
              {simResult.affectedNodeIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => onHighlightNodes(simResult.affectedNodeIds)}
                  className="mt-1 rounded-lg bg-brand/15 px-2.5 py-1 text-[11px] font-medium text-brand hover:bg-brand/25 cursor-pointer"
                >
                  Highlight Affected ({simResult.affectedNodeIds.length})
                </button>
              )}
            </div>
          </div>
        )}

        {tab === "capacity" && (
          <div className="space-y-2 rounded-xl border border-surface-border bg-base/80 p-3">
            <div className="flex items-center gap-1.5 font-semibold">
              <Cpu className="h-3.5 w-3.5 text-brand" />
              <span>Capacity &amp; Cost Projection</span>
            </div>
            <p className="text-[10px] text-copy-faint">{capacity.label}</p>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <label className="text-[11px] text-copy-muted">
                RPS
                <input
                  type="number"
                  min={0}
                  value={rps}
                  onChange={(e) => setRps(Number(e.target.value) || 0)}
                  className="mt-0.5 w-full rounded-lg border border-surface-border bg-surface px-2 py-1 text-xs text-copy-primary"
                />
              </label>
              <label className="text-[11px] text-copy-muted">
                DB Storage (GB)
                <input
                  type="number"
                  min={1}
                  value={dbStorageGb}
                  onChange={(e) => setDbStorageGb(Number(e.target.value) || 1)}
                  className="mt-0.5 w-full rounded-lg border border-surface-border bg-surface px-2 py-1 text-xs text-copy-primary"
                />
              </label>
            </div>

            <label className="flex items-center gap-2 text-[11px] text-copy-secondary cursor-pointer">
              <input
                type="checkbox"
                checked={multiRegion}
                onChange={(e) => setMultiRegion(e.target.checked)}
                className="accent-brand"
              />
              Multi-region active-active
            </label>

            <div className="border-t border-surface-border pt-2 space-y-1 text-[11px]">
              <p>Bandwidth: {capacity.bandwidthMbps} Mbps</p>
              <p>Compute Instances: {capacity.recommendedComputeInstances}</p>
              <p>12-Mo Storage: {capacity.projectedStorage12MonthsGb} GB</p>
              <p className="font-semibold text-brand">
                Est. Monthly: \${capacity.estimatedMonthlyUsdRange.min} – \$
                {capacity.estimatedMonthlyUsdRange.max}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
