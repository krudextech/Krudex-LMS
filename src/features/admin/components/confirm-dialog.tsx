"use client";

import { useState, type ReactNode } from "react";
import { Button, Dialog, DialogClose, DialogContent, type ButtonVariant } from "@/components/ui";
import type { ActionResult } from "@/lib/action";
import { useAdminAction } from "./use-admin-action";

type ConfirmDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  confirmVariant?: ButtonVariant;
  confirmDisabled?: boolean;
  /** Toast shown when the action succeeds. */
  success: string;
  successDescription?: string;
  action: () => Promise<ActionResult<unknown>>;
  /** Extra form controls, e.g. a note. */
  children?: ReactNode;
};

/** Confirm/cancel dialog for an admin action. Failures (including the database's own messages) show inside the dialog. */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  confirmVariant = "primary",
  confirmDisabled,
  success,
  successDescription,
  action,
  children,
}: ConfirmDialogProps) {
  const [error, setError] = useState<string>();
  const { run, pending } = useAdminAction();

  function change(next: boolean) {
    if (pending) return;
    setError(undefined);
    onOpenChange(next);
  }

  return (
    <Dialog open={open} onOpenChange={change}>
      <DialogContent
        title={title}
        description={description}
        footer={
          <>
            <DialogClose asChild>
              <Button variant="secondary" disabled={pending}>
                Cancel
              </Button>
            </DialogClose>
            <Button
              variant={confirmVariant}
              loading={pending}
              disabled={confirmDisabled}
              onClick={() => {
                setError(undefined);
                run(action, { success, successDescription, onSuccess: () => onOpenChange(false), onError: setError });
              }}
            >
              {confirmLabel}
            </Button>
          </>
        }
      >
        {children}
        <div aria-live="polite" className="empty:hidden">
          {error && <p className="rounded-control border border-danger bg-danger-soft px-3 py-2 text-sm text-danger">{error}</p>}
        </div>
      </DialogContent>
    </Dialog>
  );
}
