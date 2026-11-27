import { createClient } from "@/lib/supabase/server";

// Reads cookies through createClient(), so callers render inside <Suspense> (the route's loading.tsx).

/** Names of the categories a learner picked as interests, in catalog order. */
export async function getInterestNames(categoryIds: string[]): Promise<string[]> {
  if (categoryIds.length === 0) return [];
  const supabase = await createClient();
  const { data, error } = await supabase.from("categories").select("name").in("id", categoryIds).order("position");
  if (error) throw new Error(`Could not load your interests: ${error.message}`);
  return data.map((c) => c.name);
}
