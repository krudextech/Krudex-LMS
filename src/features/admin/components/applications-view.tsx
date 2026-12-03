import { ExternalLink } from "lucide-react";
import { EmptyGrading } from "@/components/art";
import { Badge, EmptyState, Skeleton } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { getApplications } from "../queries";
import { ApplicationActions } from "./application-actions";

function SampleLink({ url }: { url: string }) {
  let host = url;
  try {
    host = new URL(url).host;
  } catch {
    // The database only guarantees an http(s) prefix; show the raw text if it doesn't parse.
  }
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex max-w-full items-center gap-1 text-sm font-medium text-accent underline underline-offset-4"
    >
      <span className="truncate">Work sample on {host}</span>
      <ExternalLink strokeWidth={1.5} aria-hidden="true" className="size-4 shrink-0" />
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  );
}

/** Pending queue and the last 20 decisions. Reads the session, so render inside <Suspense>. */
export async function ApplicationsView() {
  const { pending, decided } = await getApplications();

  return (
    <>
      <section aria-labelledby="pending-heading" className="flex flex-col gap-4">
        <h2 id="pending-heading" className="text-xl font-semibold">
          Waiting for a decision{pending.length > 0 && <span className="text-muted"> ({pending.length})</span>}
        </h2>
        {pending.length === 0 ? (
          <EmptyState
            illustration={<EmptyGrading />}
            title="No applications waiting"
            description="When someone applies to teach, their application shows up here, oldest first."
          />
        ) : (
          <ul className="flex flex-col divide-y divide-border rounded-card border border-border bg-surface">
            {pending.map((a) => (
              <li key={a.id} className="flex flex-col gap-3 p-4 sm:p-6">
                <div className="flex min-w-0 flex-col gap-1">
                  <h3 className="break-words text-lg font-semibold text-text">{a.name}</h3>
                  <p className="text-sm text-muted">
                    {a.email && <span className="break-all">{a.email} &middot; </span>}
                    Applied <time dateTime={a.submittedAt}>{formatDate(a.submittedAt)}</time>
                  </p>
                </div>
                <p className="break-words font-medium text-text">{a.headline}</p>
                <p className="max-w-prose whitespace-pre-line break-words text-sm text-text">{a.expertise}</p>
                {a.sampleUrl ? <SampleLink url={a.sampleUrl} /> : <p className="text-sm text-muted">No work sample provided.</p>}
                <ApplicationActions id={a.id} name={a.name} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="decided-heading" className="flex flex-col gap-4">
        <h2 id="decided-heading" className="text-xl font-semibold">
          Recently decided
        </h2>
        {decided.length === 0 ? (
          <p className="text-sm text-muted">No applications have been decided yet.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border rounded-card border border-border bg-surface">
            {decided.map((a) => (
              <li key={a.id} className="flex flex-col gap-1 p-4">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <h3 className="break-words font-medium text-text">{a.name}</h3>
                  <Badge dot variant={a.outcome === "approved" ? "success" : "danger"}>{a.outcome === "approved" ? "Approved" : "Declined"}</Badge>
                  <span className="text-sm text-muted">
                    <time dateTime={a.decidedAt}>{formatDate(a.decidedAt)}</time>
                    {a.decidedBy && <> by {a.decidedBy}</>}
                  </span>
                </div>
                <p className="break-words text-sm text-muted">{a.headline}</p>
                {a.note && (
                  <p className="break-words text-sm text-text">
                    <span className="font-medium">Note:</span> {a.note}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

export function ApplicationsViewSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading applications" className="flex flex-col gap-4">
      <Skeleton className="h-7 w-56" />
      <Skeleton className="h-48 w-full" />
      <Skeleton className="h-7 w-44" />
      <Skeleton className="h-20 w-full" />
    </div>
  );
}
