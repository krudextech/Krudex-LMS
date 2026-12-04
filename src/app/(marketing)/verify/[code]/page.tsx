import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CircleCheck } from "lucide-react";
import { CertificateBorder } from "@/components/art";
import { hashString } from "@/components/art/random";
import { Badge, Card, Skeleton } from "@/components/ui";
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
    <Card as="section" aria-labelledby="cert-heading" className="md:border-0 md:bg-transparent md:p-0">
      <div className="krx-draw relative md:aspect-[1123/794] [--krx-draw-duration:900ms]">
        <CertificateBorder seed={hashString(code)} className="absolute inset-0 hidden size-full md:block" />
        <div className="flex min-w-0 flex-col items-start gap-6 md:absolute md:inset-x-[11%] md:inset-y-[13%] md:justify-center md:overflow-hidden">
          {/* The stamp sits on the badge row so it stays attached to the content however the frame centres it. */}
          <div className="flex w-full items-center justify-between gap-4">
            <Badge variant="success">
              <CircleCheck strokeWidth={1.5} aria-hidden="true" className="size-4" />
              Verified certificate
            </Badge>
            <span
              aria-hidden="true"
              className="krx-stamp shrink-0 rounded-full border-2 border-success px-3 py-1 text-sm font-semibold uppercase tracking-widest text-success [--krx-stamp-delay:0ms] md:[--krx-stamp-delay:900ms]"
            >
              Verified
            </span>
          </div>
          <div className="flex min-w-0 max-w-full flex-col gap-1">
            <h2 id="cert-heading" className="break-words font-display text-3xl md:line-clamp-2">
              {cert.learner_name}
            </h2>
            <p className="break-words text-muted md:line-clamp-2">completed {cert.course_title}</p>
          </div>
          <dl className="grid w-full gap-4 border-t border-border pt-6 sm:grid-cols-3">
            <div className="min-w-0">
              <dt className="text-sm text-muted">Instructor</dt>
              <dd className="break-words font-medium text-text">{cert.instructor_name}</dd>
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
        </div>
      </div>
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
      <Link href="/verify" className="font-medium text-accent underline-offset-4 hover:underline">
        Check a different certificate
      </Link>
    </div>
  );
}
