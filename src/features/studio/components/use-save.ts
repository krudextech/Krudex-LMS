"use client";

import { useCallback, useEffect, useState } from "react";
import { useToast } from "@/components/ui";
import { fail, type ActionResult } from "@/lib/action";

export type SaveStatus = { ok: boolean; message: string } | null;

/**
 * Runs a server action with a pending flag and feedback. `inline: true` leaves the message in `status` for a
 * <SaveMessage/> next to the form; otherwise the result is a toast. Errors always carry the action's own message.
 */
export function useSave() {
  const { toast } = useToast();
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState<SaveStatus>(null);

  const run = useCallback(
    async <T,>(action: () => Promise<ActionResult<T>>, opts: { success?: string; inline?: boolean } = {}) => {
      setPending(true);
      let result: ActionResult<T>;
      try {
        result = await action();
      } catch {
        result = fail("INTERNAL", "We couldn't reach the server. Check your connection and try again.");
      }
      setPending(false);
      const message = result.ok ? (opts.success ?? "Saved.") : result.error.message;
      if (opts.inline) setStatus({ ok: result.ok, message });
      else toast({ title: message, variant: result.ok ? "success" : "danger" });
      return result;
    },
    [toast],
  );

  const clear = useCallback(() => setStatus(null), []);
  return { pending, status, run, clear };
}

/** Asks the browser to confirm leaving the page while there are unsaved edits. */
export function useUnsavedWarning(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);
}
