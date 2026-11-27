import { createClient } from "@/lib/supabase/server";

// Reads cookies through createClient(), so callers render inside <Suspense> (the route's loading.tsx).

/** The user's most recent application, or null. Admins can read everyone's, so this filters on the user. */
export async function getLatestApplication(userId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("instructor_applications")
    .select("id, headline, status, note, created_at, decided_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(`Could not load your application: ${error.message}`);
  return data;
}
