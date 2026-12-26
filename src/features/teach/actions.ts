"use server";

import { revalidatePath } from "next/cache";
import { fail, fromDbError, ok, parse, type ActionResult } from "@/lib/action";
import { getCurrentUser, isInstructor } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { applicationSchema, type ApplicationInput } from "./schemas";

export async function applyToTeach(input: ApplicationInput): Promise<ActionResult<null>> {
  const parsed = parse(applicationSchema, input);
  if (!parsed.ok) return parsed.result;
  const user = await getCurrentUser();
  if (!user) return fail("UNAUTHENTICATED", "Your session has ended. Log in again.");
  if (user.suspended) return fail("FORBIDDEN", "Your account is suspended, so you can't apply to teach. If this is a mistake, write to us from the Contact page.");
  if (isInstructor(user)) return fail("CONFLICT", "You can already teach on Krudex. Open the Studio to start a course.");

  const supabase = await createClient();
  const { headline, expertise, sampleUrl } = parsed.data;
  const { error } = await supabase
    .from("instructor_applications")
    .insert({ user_id: user.id, headline, expertise, sample_url: sampleUrl || null });
  // The unique index allows one pending application per user (23505).
  if (error) return fromDbError(error, "You already have an application under review.");
  revalidatePath("/teach/apply");
  return ok(null);
}
