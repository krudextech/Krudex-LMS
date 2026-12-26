import { EmptyNotifications } from "@/components/art";
import { Badge, Button, EmptyState, Skeleton } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { getMessages, type SupportMessage } from "../queries";
import { SUPPORT_TOPICS } from "../schemas";
import { CloseMessageButton } from "./close-message-button";

function replyLink({ email, topic, body, sentAt }: SupportMessage) {
  const quoted = body.slice(0, 1000).split("\n").map((line) => `> ${line}`).join("\n");
  const params = { subject: `Your message to Krudex: ${SUPPORT_TOPICS[topic]}`, body: `\n\nOn ${formatDate(sentAt)} you wrote:\n${quoted}` };
  // mailto: needs %20 for spaces; URLSearchParams would write "+".
  return `mailto:${encodeURIComponent(email)}?${Object.entries(params).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("&")}`;
}

/** Unanswered messages, oldest first, and the last 20 answered. Reads the session, so render inside <Suspense>. */
export async function MessagesView() {
  const { open, openTotal, closed } = await getMessages();

  return (
    <>
      <section aria-labelledby="open-heading" className="flex flex-col gap-4">
        <h2 id="open-heading" className="text-2xl">
          Waiting for an answer{openTotal > 0 && <span className="text-muted"> ({openTotal})</span>}
        </h2>
        {open.length === 0 ? (
          <EmptyState
            illustration={<EmptyNotifications />}
            title="No messages waiting"
            description="When someone writes from the contact page, their message shows up here, oldest first."
          />
        ) : (
          <ul className="flex flex-col divide-y divide-border rounded-card border border-border bg-surface">
            {open.map((m) => (
              <li key={m.id} className="flex flex-col gap-3 p-4 sm:p-6">
                <div className="flex min-w-0 flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <h3 className="break-words text-lg font-semibold text-text">{m.name}</h3>
                    <Badge>{SUPPORT_TOPICS[m.topic]}</Badge>
                  </div>
                  <p className="text-sm text-muted">
                    <span className="break-all">{m.email}</span> &middot; {m.hasAccount ? "Has an account" : "No account linked"} &middot;{" "}
                    <time dateTime={m.sentAt}>{formatDate(m.sentAt)}</time>
                  </p>
                </div>
                <p className="max-w-prose whitespace-pre-line break-words text-sm text-text">{m.body}</p>
                <div className="flex flex-wrap gap-2">
                  <Button asChild size="sm">
                    <a href={replyLink(m)}>
                      Reply by email<span className="sr-only"> to {m.name}</span>
                    </a>
                  </Button>
                  <CloseMessageButton id={m.id} name={m.name} closed={false} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="closed-heading" className="flex flex-col gap-4">
        <h2 id="closed-heading" className="text-2xl">
          Recently answered
        </h2>
        {closed.length === 0 ? (
          <p className="text-sm text-muted">No messages have been marked as answered yet.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border rounded-card border border-border bg-surface">
            {closed.map((m) => (
              <li key={m.id} className="flex flex-wrap items-start justify-between gap-3 p-4">
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <h3 className="break-words font-medium text-text">{m.name}</h3>
                  <p className="text-sm text-muted">
                    {SUPPORT_TOPICS[m.topic]} &middot; answered {m.closedAt && <time dateTime={m.closedAt}>{formatDate(m.closedAt)}</time>}
                    {m.closedBy && <> by {m.closedBy}</>}
                  </p>
                  <p className="line-clamp-2 break-words text-sm text-text">{m.body}</p>
                </div>
                <CloseMessageButton id={m.id} name={m.name} closed />
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

export function MessagesViewSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading messages" className="flex flex-col gap-4">
      <Skeleton className="h-7 w-56" />
      <Skeleton className="h-48 w-full" />
      <Skeleton className="h-7 w-44" />
      <Skeleton className="h-20 w-full" />
    </div>
  );
}
