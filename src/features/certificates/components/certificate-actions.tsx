"use client";

import { Link2, Printer } from "lucide-react";
import { Button, useToast } from "@/components/ui";

export function CertificateActions({ verifyUrl }: { verifyUrl: string }) {
  const { toast } = useToast();

  async function copy() {
    try {
      await navigator.clipboard.writeText(verifyUrl);
      toast({ title: "Link copied", description: "Anyone with it can check this certificate.", variant: "success" });
    } catch {
      toast({ title: "Couldn't copy the link", description: `Copy it by hand: ${verifyUrl}`, variant: "danger" });
    }
  }

  return (
    <div className="flex flex-wrap gap-3">
      <Button onClick={() => window.print()}>
        <Printer strokeWidth={1.5} aria-hidden="true" className="size-4" />
        Print or save as PDF
      </Button>
      <Button variant="secondary" onClick={copy}>
        <Link2 strokeWidth={1.5} aria-hidden="true" className="size-4" />
        Copy verification link
      </Button>
    </div>
  );
}
