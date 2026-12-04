"use client";

import * as React from "react";
import { useRealtimeRun } from "@trigger.dev/react-hooks";
import {
  AlertTriangle,
  Crosshair,
  Loader2,
  ShieldCheck,
  Sparkles,
  Wrench,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { ReviewFinding, ReviewSeverity } from "@/lib/ai-review-schema";
import { cn } from "@/lib/utils";
import type { reviewArchitectureTask } from "@/src/trigger/review-architecture";
import type { CanvasEdge, CanvasNode } from "@/types/canvas";

export interface SavedArchitectureReview {
  id: string;
  score: number;
  summary: string;
  findings: ReviewFinding[];
  createdAt: string;
}

export interface ArchitectureReviewModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  canEdit: boolean;
  getSnapshot: () => { nodes: CanvasNode[]; edges: CanvasEdge[] };
  onFocusNode: (nodeId: string) => void;
  onApplyRemediation?: (prompt: string) => Promise<void>;
}

const SEVERITY_ORDER: ReviewSeverity[] = ["CRITICAL", "HIGH", "MEDIUM", "LOW"];

const SEVERITY_STYLES: Record<ReviewSeverity, string> = {
  CRITICAL: "border-state-error/40 bg-state-error/10 text-state-error",
  HIGH: "border-state-warning/40 bg-state-warning/10 text-state-warning",
  MEDIUM: "border-brand/40 bg-accent-dim text-brand",
  LOW: "border-surface-border bg-subtle text-copy-secondary",
};

function ReviewRunTracker({
  runId,
  accessToken,
  onFinished,
  onError,
}: {
  runId: string;
  accessToken: string;
  onFinished: () => void;
  onError: (msg: string) => void;
}) {
  const { run, error } = useRealtimeRun<typeof reviewArchitectureTask>(runId, {
    accessToken,
  });
  const handledRef = React.useRef(false);

  React.useEffect(() => {
    if (handledRef.current) return;
    if (error) {
      handledRef.current = true;
      onError(error.message || "Failed to track review run.");
      return;
    }
    if (!run) return;
    if (run.status === "COMPLETED") {
      handledRef.current = true;
      onFinished();
    } else if (
      run.status === "FAILED" ||
      run.status === "CRASHED" ||
      run.status === "CANCELED" ||
      run.status === "TIMED_OUT" ||
      run.status === "SYSTEM_FAILURE"
    ) {
      handledRef.current = true;
      onError(run.error?.message || `Review run ended with status ${run.status}`);
    }
  }, [error, onError, onFinished, run]);

  return null;
}

export function ArchitectureReviewModal({
  open,
  onOpenChange,
  projectId,
  canEdit,
  getSnapshot,
  onFocusNode,
  onApplyRemediation,
}: ArchitectureReviewModalProps) {
  const [reviews, setReviews] = React.useState<SavedArchitectureReview[]>([]);
  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [activeRun, setActiveRun] = React.useState<{
    runId: string;
    token: string;
  } | null>(null);
  const [applyingId, setApplyingId] = React.useState<string | null>(null);

  const fetchReviews = React.useCallback(async () => {
    if (!projectId) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/projects/${projectId}/reviews`, {
        cache: "no-store",
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || `Failed to load reviews (${res.status})`);
      }
      const data = (await res.json()) as { reviews?: SavedArchitectureReview[] };
      setReviews(data.reviews ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load reviews.");
    } finally {
      setIsLoading(false);
    }
  }, [projectId]);

  React.useEffect(() => {
    if (!open || !projectId) return;
    let cancelled = false;
    fetch(`/api/projects/${projectId}/reviews`, { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(data.error || `Failed to load reviews (${res.status})`);
        }
        return res.json() as Promise<{ reviews?: SavedArchitectureReview[] }>;
      })
      .then((data) => {
        if (!cancelled) {
          setReviews(data.reviews ?? []);
          setError(null);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load reviews.");
          setIsLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [open, projectId]);

  const handleRunReview = async () => {
    if (!canEdit || activeRun) return;
    setError(null);
    const { nodes, edges } = getSnapshot();
    if (nodes.length === 0) {
      setError("Add at least one component to the canvas before running a review.");
      return;
    }

    try {
      const res = await fetch("/api/ai/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roomId: projectId, nodes, edges }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        runId?: string;
        error?: string;
      };
      if (!res.ok || !data.runId) {
        throw new Error(data.error || "Failed to start architecture review.");
      }

      const tokenRes = await fetch("/api/ai/review/token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ runId: data.runId }),
      });
      const tokenData = (await tokenRes.json().catch(() => ({}))) as {
        token?: string;
        error?: string;
      };
      if (!tokenRes.ok || !tokenData.token) {
        throw new Error(tokenData.error || "Failed to obtain tracking token.");
      }

      setActiveRun({ runId: data.runId, token: tokenData.token });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to start review.");
    }
  };

  const latest = reviews[0] ?? null;
  const grouped = React.useMemo(() => {
    const map = new Map<ReviewSeverity, ReviewFinding[]>();
    for (const sev of SEVERITY_ORDER) map.set(sev, []);
    if (latest && Array.isArray(latest.findings)) {
      for (const f of latest.findings) {
        const list = map.get(f.severity) ?? [];
        list.push(f);
        map.set(f.severity, list);
      }
    }
    return map;
  }, [latest]);

  const handleApply = async (finding: ReviewFinding) => {
    if (!onApplyRemediation || !canEdit) return;
    setApplyingId(finding.id);
    try {
      await onApplyRemediation(
        `Apply architecture review remediation for "${finding.title}": ${finding.suggestedRemediation}`
      );
      onOpenChange(false);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to apply remediation."
      );
    } finally {
      setApplyingId(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-surface border-surface-border rounded-3xl sm:max-w-3xl h-[85vh] max-h-[85vh] flex flex-col gap-4 p-6 text-copy-primary overflow-hidden">
        {activeRun && (
          <ReviewRunTracker
            runId={activeRun.runId}
            accessToken={activeRun.token}
            onFinished={() => {
              setActiveRun(null);
              void fetchReviews();
            }}
            onError={(msg) => {
              setActiveRun(null);
              setError(msg);
            }}
          />
        )}

        <DialogHeader className="flex flex-row items-start justify-between gap-4 pr-6">
          <div>
            <DialogTitle className="flex items-center gap-2 text-base font-semibold">
              <ShieldCheck className="h-4 w-4 text-ai-text" />
              Architecture Review & Critique
            </DialogTitle>
            <DialogDescription className="text-xs text-copy-muted mt-1">
              AI-powered audit of single points of failure, bottlenecks, security gaps, and scalability.
            </DialogDescription>
          </div>

          <Button
            type="button"
            size="sm"
            disabled={!canEdit || Boolean(activeRun)}
            onClick={handleRunReview}
            className="rounded-xl bg-ai text-white hover:bg-ai/90 gap-1.5 shrink-0 cursor-pointer"
          >
            {activeRun ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Reviewing...
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                Run Review
              </>
            )}
          </Button>
        </DialogHeader>

        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-state-error/30 bg-state-error/10 px-3 py-2 text-xs text-state-error">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <ScrollArea className="flex-1 min-h-0 pr-2">
          {isLoading && !latest ? (
            <div className="flex flex-col items-center justify-center py-16 gap-2 text-copy-muted">
              <Loader2 className="h-5 w-5 animate-spin text-ai-text" />
              <span className="text-xs">Loading architecture reviews...</span>
            </div>
          ) : !latest ? (
            <div className="flex flex-col items-center justify-center py-16 text-center gap-2 text-copy-muted">
              <ShieldCheck className="h-8 w-8 text-copy-faint" />
              <p className="text-sm font-medium text-copy-primary">
                No architecture reviews yet
              </p>
              <p className="text-xs max-w-md">
                Click &ldquo;Run Review&rdquo; to audit your current canvas for SPOFs, missing caches/queues, security risks, and scalability bottlenecks.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Score Banner */}
              <div className="flex items-center justify-between gap-4 rounded-2xl border border-surface-border bg-base/70 p-4">
                <div className="space-y-1">
                  <div className="text-xs font-mono uppercase tracking-wider text-copy-muted">
                    Architecture Health Score
                  </div>
                  <p className="text-xs text-copy-secondary leading-relaxed">
                    {latest.summary}
                  </p>
                </div>
                <div
                  className={cn(
                    "flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl border font-mono",
                    latest.score >= 80
                      ? "border-state-success/40 bg-state-success/10 text-state-success"
                      : latest.score >= 55
                        ? "border-state-warning/40 bg-state-warning/10 text-state-warning"
                        : "border-state-error/40 bg-state-error/10 text-state-error"
                  )}
                >
                  <span className="text-xl font-bold">{latest.score}</span>
                  <span className="text-[10px]">/ 100</span>
                </div>
              </div>

              {/* Findings grouped by severity */}
              {SEVERITY_ORDER.map((sev) => {
                const items = grouped.get(sev) ?? [];
                if (items.length === 0) return null;
                return (
                  <div key={sev} className="space-y-2">
                    <div className="flex items-center gap-2 text-xs font-semibold text-copy-primary">
                      <span
                        className={cn(
                          "rounded-full border px-2 py-0.5 font-mono text-[10px]",
                          SEVERITY_STYLES[sev]
                        )}
                      >
                        {sev}
                      </span>
                      <span className="text-copy-muted font-mono text-[11px]">
                        ({items.length})
                      </span>
                    </div>

                    {items.map((finding) => (
                      <div
                        key={finding.id}
                        className="rounded-2xl border border-surface-border bg-elevated/60 p-4 space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h4 className="text-sm font-semibold text-copy-primary">
                              {finding.title}
                            </h4>
                            <span className="text-[10px] font-mono text-copy-muted">
                              {finding.category.replace(/_/g, " ")}
                            </span>
                          </div>
                          {finding.affectedNodeIds.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {finding.affectedNodeIds.map((nid) => (
                                <button
                                  key={nid}
                                  type="button"
                                  onClick={() => {
                                    onFocusNode(nid);
                                    onOpenChange(false);
                                  }}
                                  className="inline-flex items-center gap-1 rounded-lg border border-surface-border bg-base px-2 py-0.5 text-[10px] font-mono text-brand hover:bg-subtle cursor-pointer"
                                >
                                  <Crosshair className="h-2.5 w-2.5" />
                                  {nid}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        <p className="text-xs text-copy-secondary leading-relaxed">
                          {finding.description}
                        </p>

                        <div className="rounded-xl border border-surface-border bg-base/70 p-2.5 text-xs space-y-1">
                          <div className="font-medium text-copy-primary">
                            Suggested Remediation
                          </div>
                          <p className="text-copy-muted">
                            {finding.suggestedRemediation}
                          </p>
                          <p className="text-[11px] text-state-success">
                            Expected improvement: {finding.expectedImprovement}
                          </p>
                        </div>

                        {canEdit && onApplyRemediation && (
                          <div className="flex justify-end">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={applyingId === finding.id}
                              onClick={() => void handleApply(finding)}
                              className="h-7 rounded-xl border-surface-border bg-base text-xs text-ai-text hover:bg-subtle gap-1.5 cursor-pointer"
                            >
                              {applyingId === finding.id ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <Wrench className="h-3 w-3" />
                              )}
                              Apply with AI Architect
                            </Button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
