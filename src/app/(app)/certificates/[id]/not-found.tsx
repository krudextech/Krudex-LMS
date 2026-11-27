import Link from "next/link";
import { NotFoundArt } from "@/components/art";
import { Button } from "@/components/ui";

export default function CertificateNotFound() {
  return (
    <div className="flex flex-col items-start gap-6 rounded-card border border-dashed border-border-strong p-6 sm:flex-row sm:items-center sm:p-8">
      <div className="w-32 shrink-0 text-text sm:w-40">
        <NotFoundArt />
      </div>
      <div className="flex min-w-0 flex-col items-start gap-2">
        <h1 className="text-2xl">We couldn&apos;t find that certificate</h1>
        <p className="max-w-prose text-sm text-muted">
          It may belong to another account, or the link may be wrong. Your own certificates are all in one place.
        </p>
        <div className="pt-2">
          <Button asChild>
            <Link href="/certificates">Go to my certificates</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
