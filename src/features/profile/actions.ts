"use server";

import { revalidatePath } from "next/cache";
import { fail, fromDbError, ok, parse, type ActionResult } from "@/lib/action";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { profileSchema, type ProfileInput } from "./schemas";

/** Updates the public profile (name and bio). The avatar goes through attachMedia({ kind: "avatar" }). */
export async function updateProfile(input: ProfileInput): Promise<ActionResult<null>> {
  const parsed = parse(profileSchema, input);
  if (!parsed.ok) return parsed.result;
  const user = await getCurrentUser();
  if (!user) return fail("UNAUTHENTICATED", "Your session has ended. Log in again.");
  // RLS would let a suspended user edit their own profile, so the rule is enforced here.
  if (user.suspended) return fail("FORBIDDEN", "Your account is suspended, so you can't change your profile. If this is a mistake, write to us from the Contact page.");

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ full_name: parsed.data.fullName, bio: parsed.data.bio || null })
    .eq("id", user.id);
  if (error) return fromDbError(error);
  // The name and avatar show in the shell, on certificates and on course pages.
  revalidatePath("/", "layout");
  return ok(null);
}
