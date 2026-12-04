"use client";

import * as React from "react";
import { Command, Search } from "lucide-react";

export interface PaletteCommand {
  id: string;
  label: string;
  category: string;
  shortcut?: string;
  action: () => void;
}

export interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  commands: readonly PaletteCommand[];
}

export function CommandPalette({
  isOpen,
  onClose,
  commands,
}: CommandPaletteProps) {
  const [query, setQuery] = React.useState("");
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (!isOpen) return;
    requestAnimationFrame(() => {
      setQuery("");
      inputRef.current?.focus();
    });
  }, [isOpen]);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter(
      (c) =>
        c.label.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q)
    );
  }, [commands, query]);

  if (!isOpen) return null;

  return (
    <div
      data-export-ignore="true"
      role="dialog"
      aria-label="Command palette"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 pt-24 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            onClose();
          }
        }}
        className="w-full max-w-md overflow-hidden rounded-2xl border border-surface-border bg-surface shadow-2xl"
      >
        <div className="flex items-center gap-2 border-b border-surface-border px-3 py-2.5">
          <Search className="h-4 w-4 text-copy-muted" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a command or search..."
            aria-label="Command search"
            className="flex-1 bg-transparent text-xs text-copy-primary placeholder:text-copy-faint focus:outline-none"
          />
          <span className="flex items-center gap-0.5 rounded bg-base px-1.5 py-0.5 font-mono text-[10px] text-copy-faint">
            <Command className="h-2.5 w-2.5" />K
          </span>
        </div>

        <div className="max-h-72 overflow-y-auto p-1.5">
          {filtered.length === 0 ? (
            <p className="px-3 py-6 text-center text-xs text-copy-muted">
              No matching commands.
            </p>
          ) : (
            filtered.map((cmd) => (
              <button
                key={cmd.id}
                type="button"
                onClick={() => {
                  cmd.action();
                  onClose();
                }}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs text-copy-primary hover:bg-elevated cursor-pointer"
              >
                <div>
                  <span className="font-medium">{cmd.label}</span>
                  <span className="ml-2 text-[10px] text-copy-muted">
                    {cmd.category}
                  </span>
                </div>
                {cmd.shortcut && (
                  <span className="font-mono text-[10px] text-copy-faint">
                    {cmd.shortcut}
                  </span>
                )}
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
