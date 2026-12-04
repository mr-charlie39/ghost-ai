"use client";

import * as React from "react";
import {
  CheckCircle2,
  CornerDownRight,
  Crosshair,
  Loader2,
  MessageSquare,
  RotateCcw,
  Send,
  Trash2,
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
import { cn } from "@/lib/utils";
import type { CanvasEdge, CanvasNode } from "@/types/canvas";

export interface NodeCommentItem {
  id: string;
  nodeId: string;
  parentId: string | null;
  authorId: string;
  authorName: string;
  authorAvatar: string | null;
  content: string;
  resolved: boolean;
  createdAt: string;
  replies: NodeCommentItem[];
}

export interface NodeCommentsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  canEdit: boolean;
  selectedNodeId: string | null;
  selectedNodeLabel: string | null;
  getSnapshot: () => { nodes: CanvasNode[]; edges: CanvasEdge[] };
  onFocusNode: (nodeId: string) => void;
  onCommentCountsChange?: (counts: Record<string, number>) => void;
}

export function NodeCommentsModal({
  open,
  onOpenChange,
  projectId,
  canEdit,
  selectedNodeId,
  selectedNodeLabel,
  getSnapshot,
  onFocusNode,
  onCommentCountsChange,
}: NodeCommentsModalProps) {
  const [comments, setComments] = React.useState<NodeCommentItem[]>([]);
  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [filterBySelected, setFilterBySelected] = React.useState(false);
  const [newContent, setNewContent] = React.useState("");
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [replyingToId, setReplyingToId] = React.useState<string | null>(null);
  const [replyContent, setReplyContent] = React.useState("");

  const syncCounts = React.useCallback(
    (list: NodeCommentItem[]) => {
      if (!onCommentCountsChange) return;
      const counts: Record<string, number> = {};
      for (const c of list) {
        if (!c.resolved) {
          counts[c.nodeId] = (counts[c.nodeId] ?? 0) + 1;
        }
      }
      onCommentCountsChange(counts);
    },
    [onCommentCountsChange]
  );

  React.useEffect(() => {
    if (!open || !projectId) return;
    let cancelled = false;
    fetch(`/api/projects/${projectId}/comments`, { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(data.error || "Failed to load comments");
        }
        return res.json() as Promise<{ comments?: NodeCommentItem[] }>;
      })
      .then((data) => {
        if (!cancelled) {
          const list = data.comments ?? [];
          setComments(list);
          syncCounts(list);
          setError(null);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load comments.");
          setIsLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [open, projectId, syncCounts]);

  const activeNodeIds = React.useMemo(() => {
    if (!open) return new Set<string>();
    return new Set(getSnapshot().nodes.map((n) => n.id));
  }, [open, getSnapshot]);

  const displayedComments = React.useMemo(() => {
    if (filterBySelected && selectedNodeId) {
      return comments.filter((c) => c.nodeId === selectedNodeId);
    }
    return comments;
  }, [comments, filterBySelected, selectedNodeId]);

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit || !selectedNodeId || !newContent.trim() || isSubmitting) return;
    setIsSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/projects/${projectId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nodeId: selectedNodeId,
          content: newContent.trim(),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        comment?: NodeCommentItem;
        error?: string;
      };
      if (!res.ok || !data.comment) {
        throw new Error(data.error || "Failed to post comment.");
      }
      const updated = [data.comment, ...comments];
      setComments(updated);
      syncCounts(updated);
      setNewContent("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to post comment.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReply = async (parentId: string, nodeId: string) => {
    if (!canEdit || !replyContent.trim()) return;
    setError(null);
    try {
      const res = await fetch(`/api/projects/${projectId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nodeId,
          parentId,
          content: replyContent.trim(),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        comment?: NodeCommentItem;
        error?: string;
      };
      if (!res.ok || !data.comment) {
        throw new Error(data.error || "Failed to post reply.");
      }
      const reply = data.comment;
      const updated = comments.map((c) =>
        c.id === parentId ? { ...c, replies: [...c.replies, reply] } : c
      );
      setComments(updated);
      setReplyingToId(null);
      setReplyContent("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to post reply.");
    }
  };

  const handleToggleResolved = async (comment: NodeCommentItem) => {
    if (!canEdit) return;
    try {
      const res = await fetch(
        `/api/projects/${projectId}/comments/${comment.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ resolved: !comment.resolved }),
        }
      );
      if (!res.ok) throw new Error("Failed to update comment status.");
      const updated = comments.map((c) =>
        c.id === comment.id ? { ...c, resolved: !comment.resolved } : c
      );
      setComments(updated);
      syncCounts(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update comment.");
    }
  };

  const handleDelete = async (commentId: string) => {
    if (!canEdit) return;
    try {
      const res = await fetch(
        `/api/projects/${projectId}/comments/${commentId}`,
        { method: "DELETE" }
      );
      if (!res.ok) throw new Error("Failed to delete comment.");
      const updated = comments.filter((c) => c.id !== commentId);
      setComments(updated);
      syncCounts(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete comment.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-surface border-surface-border rounded-3xl sm:max-w-2xl h-[82vh] max-h-[82vh] flex flex-col gap-4 p-6 text-copy-primary overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-semibold">
            <MessageSquare className="h-4 w-4 text-brand" />
            Node Comments & Threads
          </DialogTitle>
          <DialogDescription className="text-xs text-copy-muted">
            Discuss architecture decisions anchored to specific nodes on the canvas.
          </DialogDescription>
        </DialogHeader>

        {selectedNodeId && (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-surface-border bg-base/70 px-3 py-2 text-xs">
            <div className="truncate">
              <span className="text-copy-muted">Selected node: </span>
              <span className="font-mono text-brand">
                {selectedNodeLabel || selectedNodeId}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setFilterBySelected((v) => !v)}
              className="text-[11px] font-medium text-brand hover:underline shrink-0 cursor-pointer"
            >
              {filterBySelected ? "Show all comments" : "Filter to selected"}
            </button>
          </div>
        )}

        {canEdit && (
          <form onSubmit={handleAddComment} className="flex items-center gap-2">
            <Input
              value={newContent}
              onChange={(e) => setNewContent(e.target.value)}
              placeholder={
                selectedNodeId
                  ? `Comment on ${selectedNodeLabel || selectedNodeId}...`
                  : "Select a node on the canvas first to add a comment"
              }
              disabled={!selectedNodeId || isSubmitting}
              className="flex-1 h-9 text-xs bg-base border-surface-border text-copy-primary"
            />
            <Button
              type="submit"
              size="sm"
              disabled={!selectedNodeId || !newContent.trim() || isSubmitting}
              className="h-9 rounded-xl bg-brand text-black hover:bg-brand/90 gap-1.5 cursor-pointer"
            >
              {isSubmitting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              Post
            </Button>
          </form>
        )}

        {error && <p className="text-xs text-state-error">{error}</p>}

        <ScrollArea className="flex-1 min-h-0 pr-2">
          {isLoading ? (
            <div className="flex items-center justify-center py-12 text-xs text-copy-muted gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-brand" />
              Loading threads...
            </div>
          ) : displayedComments.length === 0 ? (
            <div className="py-12 text-center text-xs text-copy-muted">
              No comments yet. Select a node on the canvas to start a discussion thread.
            </div>
          ) : (
            <div className="space-y-3">
              {displayedComments.map((comment) => {
                const nodeExists = activeNodeIds.has(comment.nodeId);
                return (
                  <div
                    key={comment.id}
                    className={cn(
                      "rounded-2xl border p-3.5 space-y-2",
                      comment.resolved
                        ? "border-surface-border/50 bg-base/40 opacity-70"
                        : "border-surface-border bg-elevated/60"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-xs font-semibold text-copy-primary truncate">
                          {comment.authorName}
                        </span>
                        <span className="text-[10px] text-copy-faint font-mono">
                          {new Date(comment.createdAt).toLocaleString([], {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {nodeExists ? (
                          <button
                            type="button"
                            onClick={() => {
                              onFocusNode(comment.nodeId);
                              onOpenChange(false);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-surface-border bg-base px-2 py-0.5 text-[10px] font-mono text-brand hover:bg-subtle cursor-pointer"
                          >
                            <Crosshair className="h-2.5 w-2.5" />
                            {comment.nodeId}
                          </button>
                        ) : (
                          <span className="rounded-lg border border-surface-border bg-base px-2 py-0.5 text-[10px] font-mono text-copy-faint">
                            Removed node ({comment.nodeId})
                          </span>
                        )}

                        {canEdit && (
                          <>
                            <button
                              type="button"
                              onClick={() => void handleToggleResolved(comment)}
                              title={comment.resolved ? "Reopen" : "Resolve"}
                              className="p-1 text-copy-muted hover:text-state-success cursor-pointer"
                            >
                              {comment.resolved ? (
                                <RotateCcw className="h-3.5 w-3.5" />
                              ) : (
                                <CheckCircle2 className="h-3.5 w-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDelete(comment.id)}
                              title="Delete thread"
                              className="p-1 text-copy-muted hover:text-state-error cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    <p className="text-xs text-copy-secondary leading-relaxed">
                      {comment.content}
                    </p>

                    {comment.replies.length > 0 && (
                      <div className="space-y-1.5 pl-3 border-l border-surface-border">
                        {comment.replies.map((reply) => (
                          <div key={reply.id} className="text-xs space-y-0.5">
                            <div className="flex items-center gap-1.5">
                              <CornerDownRight className="h-3 w-3 text-copy-faint" />
                              <span className="font-medium text-copy-primary">
                                {reply.authorName}
                              </span>
                              <span className="text-[10px] text-copy-faint font-mono">
                                {new Date(reply.createdAt).toLocaleTimeString([], {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </span>
                            </div>
                            <p className="text-copy-secondary pl-4">
                              {reply.content}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}

                    {canEdit && (
                      <div className="pt-1">
                        {replyingToId === comment.id ? (
                          <div className="flex items-center gap-2">
                            <Input
                              value={replyContent}
                              onChange={(e) => setReplyContent(e.target.value)}
                              placeholder="Write a reply..."
                              className="h-7 text-xs bg-base border-surface-border"
                            />
                            <Button
                              type="button"
                              size="sm"
                              onClick={() =>
                                void handleReply(comment.id, comment.nodeId)
                              }
                              className="h-7 px-2.5 text-xs bg-brand text-black cursor-pointer"
                            >
                              Reply
                            </Button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setReplyingToId(comment.id);
                              setReplyContent("");
                            }}
                            className="text-[11px] text-copy-muted hover:text-copy-primary cursor-pointer"
                          >
                            Reply
                          </button>
                        )}
                      </div>
                    )}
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
