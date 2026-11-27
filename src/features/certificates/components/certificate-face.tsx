import { Wordmark } from "@/components/shell/wordmark";
import QRCode from "qrcode";
import { CertificateBorder } from "@/components/art";
import { env } from "@/lib/env";
import { formatDate } from "@/lib/format";

type Certificate = {
  code: string;
  issuedAt: string;
  courseTitle: string;
  coverSeed: number;
  instructorName: string;
};

export const verifyUrlFor = (code: string) => `${env.siteUrl}/verify/${code}`;

function Content({ cert, learnerName, qrSvg }: { cert: Certificate; learnerName: string; qrSvg: string }) {
  return (
    <div className="flex size-full min-w-0 flex-col items-center justify-between gap-4 text-center">
      <div className="flex min-w-0 flex-col items-center gap-2 lg:gap-4">
        <Wordmark href={null} className="text-lg" />
        <h1 className="text-xl md:text-2xl lg:text-4xl">Certificate of completion</h1>
        <p className="text-sm text-muted lg:text-base">This certifies that</p>
        <p className="line-clamp-3 break-words font-display text-2xl font-semibold md:text-3xl lg:text-5xl">{learnerName}</p>
        <p className="text-sm text-muted lg:text-base">has completed</p>
        <p className="line-clamp-3 break-words text-lg font-semibold md:text-xl lg:text-3xl">{cert.courseTitle}</p>
      </div>
      <div className="flex w-full min-w-0 flex-col gap-4 text-left md:flex-row md:items-end md:justify-between">
        <dl className="grid min-w-0 gap-3">
          <div className="min-w-0">
            <dt className="text-xs text-muted">Instructor</dt>
            <dd className="break-words text-sm font-medium">{cert.instructorName}</dd>
          </div>
          <div className="min-w-0">
            <dt className="text-xs text-muted">Issued</dt>
            <dd className="text-sm font-medium">{formatDate(cert.issuedAt)}</dd>
          </div>
        </dl>
        <div className="flex min-w-0 items-end gap-3">
          <div className="min-w-0 md:text-right">
            <dl>
              <dt className="text-xs text-muted">Verification code</dt>
              <dd className="break-all font-mono text-sm font-medium">{cert.code}</dd>
            </dl>
            <p className="text-xs text-muted">Scan the code to verify</p>
          </div>
          {/* Our own SVG, generated on the server from a URL we build; it contains no user-supplied markup. */}
          <div className="size-20 shrink-0 lg:size-24 [&>svg]:size-full" dangerouslySetInnerHTML={{ __html: qrSvg }} />
        </div>
      </div>
    </div>
  );
}

/**
 * The certificate itself. Below `md` it is a plain stacked card; from `md` up (and in print, where the viewport is the
 * A4 landscape page) it is the framed landscape certificate at A4 proportions.
 */
export async function CertificateFace({ cert, learnerName }: { cert: Certificate; learnerName: string }) {
  // margin 2 keeps a quiet zone inside the SVG's own white background, so it scans on dark themes too.
  const qrSvg = await QRCode.toString(verifyUrlFor(cert.code), { type: "svg", margin: 2 });
  return (
    <div data-certificate>
      <div className="rounded-card border border-border bg-surface p-4 md:hidden">
        <Content cert={cert} learnerName={learnerName} qrSvg={qrSvg} />
      </div>
      <div className="relative hidden aspect-[1123/794] w-full bg-surface md:block">
        <CertificateBorder seed={cert.coverSeed} className="absolute inset-0 size-full" />
        <div className="absolute inset-x-[11%] inset-y-[13%]">
          <Content cert={cert} learnerName={learnerName} qrSvg={qrSvg} />
        </div>
      </div>
    </div>
  );
}
