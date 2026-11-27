"use server";

import { z } from "zod";
import { fail, fromDbError, ok, type ActionResult } from "@/lib/action";
import { getCurrentUser, isInstructor } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/** One-hour link to a learner's attached file. RLS on the row and on storage limits this to the course owner or an admin. */
export async function getSubmissionFileUrl(submissionId: string): Promise<ActionResult<{ url: string }>> {
  if (!z.uuid().safeParse(submissionId).success) return fail("VALIDATION", "Unknown submission.");
  const user = await getCurrentUser();
  if (!user) return fail("UNAUTHENTICATED", "Your session has ended. Log in again.");
  if (!isInstructor(user)) return fail("FORBIDDEN", "Only instructors can open submitted files.");

  const supabase = await createClient();
  const { data, error } = await supabase.from("submissions").select("file_path").eq("id", submissionId).maybeSingle();
  if (error) return fromDbError(error);
  if (!data?.file_path) return fail("NOT_FOUND", "This submission has no attached file.");

  const signed = await supabase.storage.from("submissions").createSignedUrl(data.file_path, 3600);
  if (signed.error || !signed.data) return fromDbError({ message: signed.error?.message ?? "No signed URL returned" });
  return ok({ url: signed.data.signedUrl });
}
