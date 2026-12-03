import type { Metadata } from "next";
import { EmptyNotifications } from "@/components/art";
import { Card, EmptyState } from "@/components/ui";
import { MarkAllReadButton, NotificationRow } from "@/features/notifications/components/notification-controls";
import { listNotifications } from "@/features/notifications/queries";
import { requireUser } from "@/lib/auth";
import { formatRelative } from "@/lib/format";
import { safeNext } from "@/lib/paths";

export const metadata: Metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const user = await requireUser("/notifications");
  const notifications = await listNotifications(user.id);
  const unread = notifications.filter((n) => !n.read_at).length;

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl">Notifications</h1>
          <p aria-live="polite" className="text-muted">
            {unread > 0 ? `${unread} unread` : "You're all caught up."}
          </p>
        </div>
        {unread > 0 && <MarkAllReadButton />}
      </div>
      {notifications.length === 0 ? (
        <EmptyState
          illustration={<EmptyNotifications />}
          title="Nothing here yet"
          description="We'll tell you when an assignment is graded, a certificate is ready, or an application is decided."
          titleAs="h2"
        />
      ) : (
        <Card className="p-0 sm:p-0">
          <ul className="divide-y divide-border">
            {notifications.map((n, i) => (
              <NotificationRow
                key={n.id}
                id={n.id}
                title={n.title}
                body={n.body}
                // Links come from our own triggers, but a path check is cheap and keeps this safe if that changes.
                href={n.link && safeNext(n.link, "") ? n.link : null}
                unread={!n.read_at}
                timeLabel={formatRelative(n.created_at)}
                createdAt={n.created_at}
                index={i}
              />
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
