"use client";

import { useState } from "react";
import { Button, Field, Textarea } from "@/components/ui";
import { decideApplication } from "../actions";
import { ConfirmDialog } from "./confirm-dialog";
import { useAdminAction } from "./use-admin-action";

export function ApplicationActions({ id, name }: { id: string; name: string }) {
  const [declining, setDeclining] = useState(false);
  const [note, setNote] = useState("");
  const { run, pending } = useAdminAction();

  return (
    <div className="flex flex-wrap gap-2">
      <Button
        variant="secondary"
        size="sm"
        loading={pending}
        onClick={() =>
          run(() => decideApplication({ applicationId: id, decision: "approved" }), {
            success: "Application approved",
            successDescription: `${name} is now an instructor and has been notified.`,
          })
        }
      >
        Approve<span className="sr-only"> {name}</span>
      </Button>
      <Button variant="danger" size="sm" onClick={() => setDeclining(true)}>
        Decline<span className="sr-only"> {name}</span>
      </Button>

      <ConfirmDialog
        open={declining}
        onOpenChange={(open) => {
          if (open) return;
          setDeclining(false);
          setNote("");
        }}
        title={`Decline ${name}'s application?`}
        description="They are notified with your note and can apply again."
        confirmLabel="Decline application"
        confirmVariant="danger"
        confirmDisabled={note.trim() === ""}
        success="Application declined"
        successDescription={`${name} has been notified.`}
        action={() => decideApplication({ applicationId: id, decision: "declined", note })}
      >
        <Field label="Reason" hint="Say what was missing so they know what to add if they reapply." required>
          <Textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} rows={4} />
        </Field>
      </ConfirmDialog>
    </div>
  );
}
