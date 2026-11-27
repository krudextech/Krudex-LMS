import type { Metadata } from "next";
import Link from "next/link";
import { EmptyCertificates } from "@/components/art";
import { Button, EmptyState } from "@/components/ui";
import { CertificateCard } from "@/features/certificates/components/certificate-card";
import { listCertificates } from "@/features/certificates/queries";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Certificates" };

export default async function CertificatesPage() {
  const user = await requireUser("/certificates");
  const certificates = await listCertificates(user.id);

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl">Certificates</h1>
        <p className="text-muted">Every course you finish earns a certificate anyone can verify.</p>
      </div>
      {certificates.length === 0 ? (
        <EmptyState
          illustration={<EmptyCertificates />}
          title="Finish a course to earn your first certificate"
          description="Complete every lesson in a course and its certificate appears here, ready to print or share."
          action={
            <Button asChild>
              <Link href="/courses">Browse courses</Link>
            </Button>
          }
          titleAs="h2"
        />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {certificates.map((c) => (
            <CertificateCard
              key={c.id}
              id={c.id}
              code={c.code}
              issuedAt={c.issued_at}
              courseTitle={c.courses?.title ?? "Course"}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
