"use client";

import { useState, type ReactNode } from "react";
import { Button, Dialog, DialogClose, DialogContent, DialogTrigger } from "@/components/ui";

type ConfirmDialogProps = {
  /** The button that opens the dialog; it is rendered through DialogTrigger asChild. */
  trigger: ReactNode;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  danger?: boolean;
  /** The dialog stays open (and shows the busy state) until this settles. */
  onConfirm: () => Promise<unknown>;
};

export function ConfirmDialog({ trigger, title, description, confirmLabel, danger, onConfirm }: ConfirmDialogProps) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  async function confirm() {
    setBusy(true);
    try {
      await onConfirm();
    } finally {
      setBusy(false);
      setOpen(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !busy && setOpen(next)}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent
        title={title}
        description={description}
        footer={
          <>
            <DialogClose asChild>
              <Button variant="secondary" disabled={busy}>
                Cancel
              </Button>
            </DialogClose>
            <Button variant={danger ? "danger" : "primary"} loading={busy} onClick={confirm}>
              {confirmLabel}
            </Button>
          </>
        }
      >
        {null}
      </DialogContent>
    </Dialog>
  );
}
