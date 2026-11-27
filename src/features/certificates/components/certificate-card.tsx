import Link from "next/link";
import { Award } from "lucide-react";
import { formatDate } from "@/lib/format";

type CertificateCardProps = { id: string; code: string; issuedAt: string; courseTitle: string };

/** One link per card; the title link's ::after covers the card so it is a single tab stop. */
export function CertificateCard({ id, code, issuedAt, courseTitle }: CertificateCardProps) {
  return (
    <li className="relative flex min-w-0 flex-col gap-3 rounded-card border border-border bg-surface p-4 transition-colors duration-[var(--duration-fast)] hover:border-border-strong has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-(--focus)">
      <Award strokeWidth={1.5} aria-hidden="true" className="size-8 text-accent" />
      <h2 className="line-clamp-3 break-words text-lg">
        <Link href={`/certificates/${id}`} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
          {courseTitle}
        </Link>
      </h2>
      <dl className="mt-auto grid gap-1 text-sm">
        <div className="flex flex-wrap gap-x-2">
          <dt className="text-muted">Issued</dt>
          <dd className="text-text">{formatDate(issuedAt)}</dd>
        </div>
        <div className="flex flex-wrap gap-x-2">
          <dt className="text-muted">Code</dt>
          <dd className="break-all font-mono text-text">{code}</dd>
        </div>
      </dl>
    </li>
  );
}
