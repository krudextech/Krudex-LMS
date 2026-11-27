"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { useToast } from "@/components/ui";
import type { ActionError, ActionResult } from "@/lib/action";

/** The first field message when there is one ("Tell the applicant why…"), otherwise the general message. */
export function messageOf(error: ActionError): string {
  return Object.values(error.fieldErrors ?? {}).flat()[0] ?? error.message;
}

type RunOptions = {
  success: string;
  successDescription?: string;
  onSuccess?: () => void;
  /** Without it, failures show as a toast. Dialogs pass it to show the message inline instead. */
  onError?: (message: string) => void;
};

/** Runs an admin server action, toasts the result and refreshes the page data on success. */
export function useAdminAction() {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();

  function run(action: () => Promise<ActionResult<unknown>>, { success, successDescription, onSuccess, onError }: RunOptions) {
    startTransition(async () => {
      let result: ActionResult<unknown>;
      try {
        result = await action();
      } catch {
        result = { ok: false, error: { code: "INTERNAL", message: "We couldn't reach the server. Check your connection and try again." } };
      }
      if (result.ok) {
        toast({ variant: "success", title: success, description: successDescription });
        router.refresh();
        onSuccess?.();
        return;
      }
      const message = messageOf(result.error);
      if (onError) onError(message);
      else toast({ variant: "danger", title: "That didn't work", description: message });
    });
  }

  return { run, pending };
}
