import { redirect } from "next/navigation";
import { cache } from "react";
import type { Database } from "@/lib/database.types";
import { createClient } from "@/lib/supabase/server";
import { publicUrl } from "@/lib/storage";

export type Role = Database["public"]["Enums"]["user_role"];

export type CurrentUser = {
  id: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  bio: string | null;
  role: Role;
  suspended: boolean;
  onboarded: boolean;
  interests: string[];
  weeklyGoalMin: number | null;
};

/**
 * Data access layer: the only place that reads "who is signed in". Deduplicated per request.
 * Reads cookies, so render callers inside <Suspense>.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const claims = auth?.claims;
  if (!claims?.sub) return null;

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("id, full_name, avatar_path, bio, role, profile_private(suspended, onboarded_at, interests, weekly_goal_min)")
    .eq("id", claims.sub)
    .single();
  if (error || !profile) return null;
  const priv = profile.profile_private;

  return {
    id: profile.id,
    email: typeof claims.email === "string" ? claims.email : "",
    fullName: profile.full_name,
    avatarUrl: profile.avatar_path ? publicUrl("avatars", profile.avatar_path) : null,
    bio: profile.bio,
    role: profile.role,
    suspended: priv?.suspended ?? false,
    onboarded: Boolean(priv?.onboarded_at),
    interests: priv?.interests ?? [],
    weeklyGoalMin: priv?.weekly_goal_min ?? null,
  };
});

/** Signed-in user or a redirect to /login (back to `next` afterwards). */
export async function requireUser(next?: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(next ? `/login?next=${encodeURIComponent(next)}` : "/login");
  return user;
}

export const isInstructor = (user: Pick<CurrentUser, "role">) => user.role === "instructor" || user.role === "admin";
export const isAdmin = (user: Pick<CurrentUser, "role">) => user.role === "admin";
