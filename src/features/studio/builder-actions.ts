"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fail, fromDbError, ok, type ActionResult } from "@/lib/action";
import { getCurrentUser, isInstructor } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/** Goes back to the generated cover. RLS limits the update to the course owner or an admin. */
export async function clearCover(courseId: string): Promise<ActionResult<null>> {
  if (!z.uuid().safeParse(courseId).success) return fail("VALIDATION", "Unknown course.");
  const user = await getCurrentUser();
  if (!user) return fail("UNAUTHENTICATED", "Your session has ended. Log in again.");
  if (!isInstructor(user)) return fail("FORBIDDEN", "Only instructors can do this. Apply to teach first.");
  if (user.suspended) return fail("FORBIDDEN", "Your account is suspended, so changes can't be saved.");

  const supabase = await createClient();
  const { error } = await supabase.from("courses").update({ cover_path: null }).eq("id", courseId).select("id").single();
  if (error) return fromDbError(error);
  revalidatePath("/", "layout");
  return ok(null);
}
