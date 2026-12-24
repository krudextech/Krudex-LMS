import { createClient } from "@/lib/supabase/server";

// Reads cookies through createClient(), so callers render inside <Suspense> (the route's loading.tsx).

// shortcut: shows only the newest 50 and has no "load more"; upgrade to keyset paging on (created_at, id) when
// people accumulate more than that.
const LIMIT = 50;

export async function listNotifications(userId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("notifications")
    .select("id, title, body, link, read_at, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(LIMIT);
  if (error) throw new Error(`Could not load your notifications: ${error.message}`);
  return data;
}

export async function countUnread(userId: string): Promise<number> {
  const supabase = await createClient();
  const { count } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .is("read_at", null);
  return count ?? 0;
}
