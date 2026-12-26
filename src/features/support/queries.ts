import { createClient } from "@/lib/supabase/server";
import type { SupportTopic } from "./schemas";

// Reads cookies through createClient(), so callers render inside <Suspense>. RLS lets only admins read messages.

const COLUMNS = "id, name, email, topic, body, created_at, closed_at, user_id, closer:profiles!support_messages_closed_by_fkey(full_name)";
const OPEN_LIMIT = 100;
const CLOSED_LIMIT = 20;

export async function getMessages() {
  const supabase = await createClient();
  const [open, closed] = await Promise.all([
    // The person who has waited longest comes first.
    supabase.from("support_messages").select(COLUMNS, { count: "exact" }).is("closed_at", null).order("created_at").limit(OPEN_LIMIT),
    supabase.from("support_messages").select(COLUMNS).not("closed_at", "is", null).order("closed_at", { ascending: false }).limit(CLOSED_LIMIT),
  ]);
  if (open.error) throw new Error(`Could not load messages: ${open.error.message}`);
  if (closed.error) throw new Error(`Could not load answered messages: ${closed.error.message}`);
  const toMessage = (m: (typeof open.data)[number]) => ({
    id: m.id,
    name: m.name,
    email: m.email,
    topic: m.topic as SupportTopic,
    body: m.body,
    sentAt: m.created_at,
    closedAt: m.closed_at,
    closedBy: m.closer?.full_name ?? null,
    hasAccount: m.user_id !== null,
  });
  return { open: open.data.map(toMessage), openTotal: open.count ?? 0, closed: closed.data.map(toMessage) };
}

export type SupportMessage = Awaited<ReturnType<typeof getMessages>>["open"][number];
