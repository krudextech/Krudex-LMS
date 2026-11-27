"use client";

import { Dialog, DialogContent } from "@/components/ui";

const SHORTCUTS: [key: string, action: string][] = [
  ["J", "Previous lesson"],
  ["K", "Next lesson"],
  ["N", "Write a note"],
  ["F", "Toggle focus mode"],
  ["Space", "Play or pause the video"],
  ["?", "Show this list"],
];

export function ShortcutsDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title="Keyboard shortcuts" description="Shortcuts pause while you type in a field or a dialog is open.">
        <dl className="flex flex-col divide-y divide-border">
          {SHORTCUTS.map(([key, action]) => (
            <div key={key} className="flex items-center justify-between gap-4 py-2 text-sm">
              <dt className="text-text">{action}</dt>
              <dd>
                <kbd className="rounded-control border border-border-strong bg-surface-2 px-2 py-1 font-mono text-xs text-text">{key}</kbd>
              </dd>
            </div>
          ))}
        </dl>
      </DialogContent>
    </Dialog>
  );
}
