"use client";

import * as React from "react";
import { toPng, toSvg } from "html-to-image";
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  FileCode2,
  Image as ImageIcon,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  exportToDockerCompose,
  exportToMermaid,
  exportToTerraform,
  type ExportFormat,
} from "@/lib/canvas-export";
import { cn } from "@/lib/utils";
import type { CanvasEdge, CanvasNode } from "@/types/canvas";

export interface ExportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectName?: string;
  getSnapshot: () => { nodes: CanvasNode[]; edges: CanvasEdge[] };
}

const FORMAT_OPTIONS: Array<{
  id: ExportFormat;
  label: string;
  description: string;
  kind: "image" | "code";
}> = [
  { id: "png", label: "PNG Image", description: "High-res raster diagram", kind: "image" },
  { id: "svg", label: "SVG Vector", description: "Scalable vector diagram", kind: "image" },
  { id: "mermaid", label: "Mermaid", description: "Flowchart diagram-as-code", kind: "code" },
  { id: "docker-compose", label: "Docker Compose", description: "Starter local services", kind: "code" },
  { id: "terraform", label: "Terraform", description: "Starter AWS HCL template", kind: "code" },
];

function triggerDownload(urlOrContent: string, filename: string, mimeType?: string) {
  const link = document.createElement("a");
  if (mimeType) {
    const blob = new Blob([urlOrContent], { type: mimeType });
    const objectUrl = URL.createObjectURL(blob);
    link.href = objectUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(objectUrl);
  } else {
    link.href = urlOrContent;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }
}

export function ExportDialog({
  open,
  onOpenChange,
  projectName = "ghost-ai-architecture",
  getSnapshot,
}: ExportDialogProps) {
  const [format, setFormat] = React.useState<ExportFormat>("mermaid");
  const [mermaidDir, setMermaidDir] = React.useState<"LR" | "TB">("LR");
  const [isExporting, setIsExporting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [copied, setCopied] = React.useState(false);

  const snapshot = React.useMemo(() => {
    if (!open) return { nodes: [], edges: [] };
    return getSnapshot();
  }, [open, getSnapshot]);

  const codeResult = React.useMemo(() => {
    if (!open) return null;
    switch (format) {
      case "mermaid":
        return exportToMermaid(snapshot.nodes, snapshot.edges, mermaidDir);
      case "docker-compose":
        return exportToDockerCompose(snapshot.nodes, snapshot.edges);
      case "terraform":
        return exportToTerraform(snapshot.nodes);
      default:
        return null;
    }
  }, [open, format, mermaidDir, snapshot]);

  const handleCopy = async () => {
    if (!codeResult || !navigator?.clipboard) return;
    await navigator.clipboard.writeText(codeResult.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExport = async () => {
    setError(null);
    const slug =
      projectName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "") || "architecture";

    if (codeResult) {
      triggerDownload(codeResult.content, codeResult.filename, codeResult.mimeType);
      return;
    }

    const viewportEl = document.querySelector(
      ".react-flow__viewport"
    ) as HTMLElement | null;
    const flowRootEl = document.querySelector(".react-flow") as HTMLElement | null;
    const targetEl = flowRootEl ?? viewportEl;

    if (!targetEl) {
      setError("Canvas element is not mounted. Open a workspace first.");
      return;
    }

    setIsExporting(true);
    try {
      const filter = (node: HTMLElement) => {
        if (!node.classList) return true;
        if (node.dataset?.exportIgnore === "true") return false;
        if (
          node.classList.contains("react-flow__controls") ||
          node.classList.contains("react-flow__minimap") ||
          node.classList.contains("react-flow__panel")
        ) {
          return false;
        }
        return true;
      };

      const options = {
        backgroundColor: "#080809",
        pixelRatio: 2,
        skipFonts: true,
        filter,
      };

      if (format === "png") {
        const dataUrl = await toPng(targetEl, options);
        triggerDownload(dataUrl, `${slug}.png`);
      } else if (format === "svg") {
        const dataUrl = await toSvg(targetEl, options);
        triggerDownload(dataUrl, `${slug}.svg`);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to export canvas image."
      );
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-surface border-surface-border rounded-3xl sm:max-w-2xl max-h-[85vh] flex flex-col gap-4 p-6 text-copy-primary overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-semibold">
            {format === "png" || format === "svg" ? (
              <ImageIcon className="h-4 w-4 text-brand" />
            ) : (
              <FileCode2 className="h-4 w-4 text-brand" />
            )}
            Export Architecture
          </DialogTitle>
          <DialogDescription className="text-xs text-copy-muted">
            Export your diagram as an image, Mermaid code, or starter infrastructure configuration.
          </DialogDescription>
        </DialogHeader>

        {/* Format selector */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {FORMAT_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                setFormat(opt.id);
                setError(null);
              }}
              className={cn(
                "flex flex-col items-start rounded-xl border p-2.5 text-left transition-colors cursor-pointer",
                format === opt.id
                  ? "border-brand bg-accent-dim text-copy-primary"
                  : "border-surface-border bg-base/60 text-copy-secondary hover:bg-elevated"
              )}
            >
              <span className="text-xs font-medium">{opt.label}</span>
              <span className="text-[10px] text-copy-muted leading-tight mt-0.5">
                {opt.description}
              </span>
            </button>
          ))}
        </div>

        {format === "mermaid" && (
          <div className="flex items-center gap-2 text-xs">
            <span className="text-copy-muted">Direction:</span>
            {(["LR", "TB"] as const).map((dir) => (
              <button
                key={dir}
                type="button"
                onClick={() => setMermaidDir(dir)}
                className={cn(
                  "rounded-lg border px-2.5 py-1 font-mono text-[11px] cursor-pointer",
                  mermaidDir === dir
                    ? "border-brand bg-accent-dim text-brand"
                    : "border-surface-border bg-base text-copy-muted"
                )}
              >
                {dir === "LR" ? "Left → Right" : "Top → Bottom"}
              </button>
            ))}
          </div>
        )}

        {/* Warnings */}
        {codeResult && codeResult.warnings.length > 0 && (
          <div className="rounded-xl border border-state-warning/30 bg-state-warning/10 p-3 text-xs text-state-warning space-y-1">
            <div className="flex items-center gap-1.5 font-medium">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              <span>Important Notice ({codeResult.supportedCount}/{codeResult.totalCount} components mapped)</span>
            </div>
            <ul className="list-disc pl-5 space-y-0.5 text-[11px]">
              {codeResult.warnings.map((w, idx) => (
                <li key={idx}>{w}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Preview */}
        {codeResult ? (
          <ScrollArea className="h-64 rounded-2xl border border-surface-border bg-base p-3">
            <pre className="font-mono text-xs text-copy-secondary whitespace-pre-wrap break-words">
              {codeResult.content}
            </pre>
          </ScrollArea>
        ) : (
          <div className="rounded-2xl border border-surface-border bg-base/60 p-6 text-center text-xs text-copy-muted">
            Ready to capture {snapshot.nodes.length} nodes and {snapshot.edges.length} edges as{" "}
            <span className="font-mono text-copy-primary uppercase">{format}</span>. Editor toolbars and live cursors are automatically excluded.
          </div>
        )}

        {error && (
          <p className="text-xs text-state-error">{error}</p>
        )}

        <DialogFooter className="sm:justify-between gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onOpenChange(false)}
            className="rounded-xl text-copy-secondary hover:text-copy-primary cursor-pointer"
          >
            Close
          </Button>
          <div className="flex items-center gap-2">
            {codeResult && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleCopy}
                className="rounded-xl border-surface-border bg-base text-copy-primary hover:bg-elevated gap-1.5 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-state-success" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy
                  </>
                )}
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              disabled={isExporting}
              onClick={handleExport}
              className="rounded-xl bg-brand text-black hover:bg-brand/90 gap-1.5 cursor-pointer"
            >
              {isExporting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5" />
              )}
              Download {codeResult ? codeResult.filename : `.${format}`}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
