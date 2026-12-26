"use client";

import { Button } from "@/components/ui";
import { useAdminAction } from "@/features/admin/components/use-admin-action";
import { setMessageClosed } from "../actions";

export function CloseMessageButton({ id, name, closed }: { id: string; name: string; closed: boolean }) {
  const { run, pending } = useAdminAction();
  return (
    <Button
      variant="secondary"
      size="sm"
      loading={pending}
      onClick={() => run(() => setMessageClosed({ id, closed: !closed }), { success: closed ? "Message reopened" : "Marked as answered" })}
    >
      {closed ? "Reopen" : "Mark as answered"}
      <span className="sr-only">: {name}</span>
    </Button>
  );
}
