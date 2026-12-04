"use client";

import * as React from "react";
import {
  Camera,
  History,
  Loader2,
  RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { CanvasEdge, CanvasNode } from "@/types/canvas";

export interface CanvasVersionItem {
  id: string;
  versionNumber: number;
  createdById: string;
  createdByName: string | null;
  description: string | null;
  metadata: { nodeCount?: number; edgeCount?: number } | null;
  createdAt: string;
}

export interface VersionHistoryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  canEdit: boolean;
  getSnapshot: () => { nodes: CanvasNode[]; edges: CanvasEdge[] };
  onRestoreCanvas: (nodes: CanvasNode[], edges: CanvasEdge[]) => void;
}

export function VersionHistoryModal({
  open,
  onOpenChange,
  projectId,
  canEdit,
  getSnapshot,
  onRestoreCanvas,
}: VersionHistoryModalProps) {
  const [versions, setVersions] = React.useState<CanvasVersionItem[]>([]);
  const [isLoading, setIsLoading] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);
  const [restoringId, setRestoringId] = React.useState<string | null>(null);
  const [confirmRestore, setConfirmRestore] =
    React.useState<CanvasVersionItem | null>(null);
  const [description, setDescription] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [previewInfo, setPreviewInfo] = React.useState<{
    versionNumber: number;
    nodeLabels: string[];
    edgeCount: number;
  } | null>(null);

  React.useEffect(() => {
    if (!open || !projectId) return;
    let cancelled = false;
    fetch(`/api/projects/${projectId}/versions`, { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(data.error || "Failed to load version history");
        }
        return res.json() as Promise<{ versions?: CanvasVersionItem[] }>;
      })
      .then((data) => {
        if (!cancelled) {
          setVersions(data.versions ?? []);
          setConfirmRestore(null);
          setPreviewInfo(null);
          setError(null);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load versions.");
          setIsLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [open, projectId]);

  const handleSaveSnapshot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit || isSaving) return;
    setIsSaving(true);
    setError(null);
    try {
      const { nodes, edges } = getSnapshot();
      const res = await fetch(`/api/projects/${projectId}/versions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nodes,
          edges,
          description: description.trim() || undefined,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        version?: CanvasVersionItem;
        error?: string;
      };
      if (!res.ok || !data.version) {
        throw new Error(data.error || "Failed to save snapshot.");
      }
      setVersions((prev) => [data.version!, ...prev]);
      setDescription("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save snapshot.");
    } finally {
      setIsSaving(false);
    }
  };

  const handlePreview = async (version: CanvasVersionItem) => {
    setError(null);
    try {
      const res = await fetch(
        `/api/projects/${projectId}/versions/${version.id}`,
        { cache: "no-store" }
      );
      const data = (await res.json().catch(() => ({}))) as {
        nodes?: CanvasNode[];
        edges?: CanvasEdge[];
        error?: string;
      };
      if (!res.ok || !data.nodes || !data.edges) {
        throw new Error(data.error || "Failed to load version preview.");
      }
      setPreviewInfo({
        versionNumber: version.versionNumber,
        nodeLabels: data.nodes.map((n) => n.data?.label || n.id),
        edgeCount: data.edges.length,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to preview version.");
    }
  };

  const handleConfirmRestore = async () => {
    if (!canEdit || !confirmRestore) return;
    setRestoringId(confirmRestore.id);
    setError(null);
    try {
      // 1. Preserve current canvas before restoring an older version
      const current = getSnapshot();
      if (current.nodes.length > 0 || current.edges.length > 0) {
        await fetch(`/api/projects/${projectId}/versions`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            nodes: current.nodes,
            edges: current.edges,
            description: `Auto-backup before restoring v${confirmRestore.versionNumber}`,
          }),
        });
      }

      // 2. Fetch target snapshot and apply to Liveblocks room
      const res = await fetch(
        `/api/projects/${projectId}/versions/${confirmRestore.id}`,
        { cache: "no-store" }
      );
      const data = (await res.json().catch(() => ({}))) as {
        nodes?: CanvasNode[];
        edges?: CanvasEdge[];
        error?: string;
      };
      if (!res.ok || !data.nodes || !data.edges) {
        throw new Error(data.error || "Failed to load snapshot for restore.");
      }

      onRestoreCanvas(data.nodes, data.edges);
      setConfirmRestore(null);
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to restore version.");
    } finally {
      setRestoringId(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-surface border-surface-border rounded-3xl sm:max-w-2xl h-[82vh] max-h-[82vh] flex flex-col gap-4 p-6 text-copy-primary overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-semibold">
            <History className="h-4 w-4 text-brand" />
            Canvas Version History
          </DialogTitle>
          <DialogDescription className="text-xs text-copy-muted">
            Save snapshots of your architecture and restore any previous version safely.
          </DialogDescription>
        </DialogHeader>

        {canEdit && (
          <form onSubmit={handleSaveSnapshot} className="flex items-center gap-2">
            <Input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Snapshot description (e.g., Added Redis cache layer)"
              disabled={isSaving}
              className="flex-1 h-9 text-xs bg-base border-surface-border text-copy-primary"
            />
            <Button
              type="submit"
              size="sm"
              disabled={isSaving}
              className="h-9 rounded-xl bg-brand text-black hover:bg-brand/90 gap-1.5 cursor-pointer"
            >
              {isSaving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Camera className="h-3.5 w-3.5" />
              )}
              Save Snapshot
            </Button>
          </form>
        )}

        {confirmRestore && (
          <div className="rounded-2xl border border-state-warning/40 bg-state-warning/10 p-3.5 text-xs space-y-2">
            <p className="font-medium text-state-warning">
              Restore v{confirmRestore.versionNumber}?
            </p>
            <p className="text-copy-secondary">
              Your current canvas will be automatically saved as a backup snapshot before restoring. All active collaborators will see the restored architecture.
            </p>
            <div className="flex items-center gap-2 justify-end">
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setConfirmRestore(null)}
                className="h-7 rounded-lg text-xs cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={Boolean(restoringId)}
                onClick={() => void handleConfirmRestore()}
                className="h-7 rounded-lg bg-state-warning text-black hover:bg-state-warning/90 text-xs cursor-pointer"
              >
                {restoringId ? "Restoring..." : "Confirm Restore"}
              </Button>
            </div>
          </div>
        )}

        {previewInfo && (
          <div className="rounded-2xl border border-surface-border bg-base/80 p-3 text-xs space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-mono font-semibold text-brand">
                Preview v{previewInfo.versionNumber}
              </span>
              <span className="text-copy-muted">
                {previewInfo.nodeLabels.length} nodes · {previewInfo.edgeCount} edges
              </span>
            </div>
            <p className="text-copy-secondary truncate">
              Components:{" "}
              {previewInfo.nodeLabels.length > 0
                ? previewInfo.nodeLabels.join(", ")
                : "Empty canvas"}
            </p>
          </div>
        )}

        {error && <p className="text-xs text-state-error">{error}</p>}

        <ScrollArea className="flex-1 min-h-0 pr-2">
          {isLoading ? (
            <div className="flex items-center justify-center py-12 text-xs text-copy-muted gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-brand" />
              Loading version history...
            </div>
          ) : versions.length === 0 ? (
            <div className="py-12 text-center text-xs text-copy-muted">
              No snapshots saved yet. Click &ldquo;Save Snapshot&rdquo; to create v1.
            </div>
          ) : (
            <div className="space-y-2">
              {versions.map((v) => (
                <div
                  key={v.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-surface-border bg-elevated/60 p-3.5"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-accent-dim border border-brand/30 px-2 py-0.5 font-mono text-[10px] font-semibold text-brand">
                        v{v.versionNumber}
                      </span>
                      <span className="text-xs font-medium text-copy-primary truncate">
                        {v.description || `Snapshot v${v.versionNumber}`}
                      </span>
                    </div>
                    <div className="text-[11px] text-copy-muted font-mono">
                      {v.createdByName || "Collaborator"} ·{" "}
                      {new Date(v.createdAt).toLocaleString([], {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                      {v.metadata?.nodeCount !== undefined &&
                        ` · ${v.metadata.nodeCount} nodes`}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => void handlePreview(v)}
                      className="h-7 rounded-xl text-xs text-copy-secondary hover:text-copy-primary cursor-pointer"
                    >
                      Preview
                    </Button>
                    {canEdit && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setConfirmRestore(v)}
                        className="h-7 rounded-xl border-surface-border bg-base text-xs text-copy-primary hover:bg-subtle gap-1 cursor-pointer"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Restore
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
