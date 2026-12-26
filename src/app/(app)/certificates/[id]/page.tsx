import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { CertificateActions } from "@/features/certificates/components/certificate-actions";
import { CertificateFace, verifyUrlFor } from "@/features/certificates/components/certificate-face";
import { CertificateSkeleton } from "@/features/certificates/components/certificate-skeleton";
import { getCertificate } from "@/features/certificates/queries";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Certificate" };

// The page chrome (app header, footer, skip link) is hidden when printing so only the certificate lands on the paper.
// The shell is not editable from here, so this targets its landmarks.
const PRINT_CSS = `
@page { size: A4 landscape; margin: 0; }
@media print {
  header, nav, footer, a[href="#main"] { display: none !important; }
  main { max-width: none !important; padding: 0 !important; }
  [data-certificate] { break-inside: avoid; print-color-adjust: exact; -webkit-print-color-adjust: exact; }
}`;

async function CertificateView({ params }: { params: PageProps<"/certificates/[id]">["params"] }) {
  const { id } = await params;
  const user = await requireUser(`/certificates/${id}`);
  const cert = await getCertificate(id, user.id);
  if (!cert) notFound();

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="flex flex-col items-start gap-4 print:hidden">
        <Link href="/certificates" className="inline-flex items-center gap-1 text-sm font-medium text-accent underline-offset-4 hover:underline">
          <ArrowLeft strokeWidth={1.5} aria-hidden="true" className="size-4" />
          All certificates
        </Link>
        <CertificateActions verifyUrl={verifyUrlFor(cert.code)} />
      </div>
      <CertificateFace cert={cert} learnerName={cert.learnerName} />
    </div>
  );
}

export default function CertificatePage(props: PageProps<"/certificates/[id]">) {
  return (
    <>
      <style>{PRINT_CSS}</style>
      <Suspense fallback={<CertificateSkeleton />}>
        <CertificateView params={props.params} />
      </Suspense>
    </>
  );
}
