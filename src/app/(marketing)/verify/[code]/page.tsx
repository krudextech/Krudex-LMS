import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CircleCheck } from "lucide-react";
import { Badge, Button, Card, Skeleton } from "@/components/ui";
import { VerifyForm } from "@/features/catalog/components/verify-form";
import { verifyCertificate } from "@/features/catalog/queries";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = {
  title: "Verify a certificate",
  // Certificate pages name a learner; keep them out of search results.
  robots: { index: false },
};

function safeDecode(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

async function Result({ params }: { params: PageProps<"/verify/[code]">["params"] }) {
  const { code: raw } = await params;
  // Shown back to the visitor, so decode, trim, cap the length and upper-case it the way the database does.
  const code = safeDecode(raw).trim().toUpperCase().slice(0, 32);
  const cert = await verifyCertificate(code);

  if (!cert) {
    return (
      <div role="status" className="flex flex-col items-start gap-4 rounded-card border border-border-strong bg-surface p-6">
        <h2 className="break-all text-xl">No certificate matches {code}</h2>
        <p className="max-w-prose text-sm text-muted">
          Check the code. It&rsquo;s 10 characters, letters A&ndash;F and digits. If you copied it, make sure no extra characters came along.
        </p>
        <VerifyForm defaultValue={code} label="Try another code" />
      </div>
    );
  }

  return (
    <Card as="section" aria-labelledby="cert-heading" className="flex flex-col items-start gap-6">
      <Badge variant="success">
        <CircleCheck strokeWidth={1.5} aria-hidden="true" className="size-4" />
        Verified certificate
      </Badge>
      <div className="flex flex-col gap-1">
        <h2 id="cert-heading" className="font-display text-3xl">
          {cert.learner_name}
        </h2>
        <p className="text-muted">completed {cert.course_title}</p>
      </div>
      <dl className="grid w-full gap-4 border-t border-border pt-6 sm:grid-cols-3">
        <div className="min-w-0">
          <dt className="text-sm text-muted">Instructor</dt>
          <dd className="font-medium text-text">{cert.instructor_name}</dd>
        </div>
        <div className="min-w-0">
          <dt className="text-sm text-muted">Issued</dt>
          <dd className="font-medium text-text">{formatDate(cert.issued_at)}</dd>
        </div>
        <div className="min-w-0">
          <dt className="text-sm text-muted">Certificate code</dt>
          <dd className="break-all font-mono font-medium text-text">{code}</dd>
        </div>
      </dl>
    </Card>
  );
}

export default function VerifyCodePage({ params }: PageProps<"/verify/[code]">) {
  return (
    <div className="mx-auto flex max-w-3xl flex-col items-start gap-6 px-4 py-12">
      <h1 className="text-4xl">Certificate check</h1>
      <div className="w-full">
        <Suspense fallback={<Skeleton className="h-56 w-full rounded-card" />}>
          <Result params={params} />
        </Suspense>
      </div>
      <Button asChild variant="ghost">
        <Link href="/verify">Check a different certificate</Link>
      </Button>
    </div>
  );
}
