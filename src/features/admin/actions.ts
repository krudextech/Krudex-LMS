"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fail, fromDbError, ok, parse, type ActionResult } from "@/lib/action";
import { getCurrentUser, isAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/** Admin check for UX; the database guards and RLS are what actually enforce it. */
async function admin() {
  const user = await getCurrentUser();
  if (!user) return { error: fail("UNAUTHENTICATED", "Your session has ended. Log in again.") };
  if (!isAdmin(user) || user.suspended) return { error: fail("FORBIDDEN", "Only admins can do this.") };
  return { user, supabase: await createClient() };
}

const roleInput = z.object({ userId: z.uuid(), role: z.enum(["learner", "instructor", "admin"]) });

export async function setRole(input: z.input<typeof roleInput>): Promise<ActionResult<null>> {
  const parsed = parse(roleInput, input);
  if (!parsed.ok) return parsed.result;
  const ctx = await admin();
  if ("error" in ctx) return ctx.error!;
  const { error } = await ctx.supabase.from("profiles").update({ role: parsed.data.role }).eq("id", parsed.data.userId).select("id").single();
  if (error) return fromDbError(error);
  revalidatePath("/admin/users");
  return ok(null);
}

const suspendInput = z.object({ userId: z.uuid(), suspended: z.boolean() });

export async function setSuspended(input: z.input<typeof suspendInput>): Promise<ActionResult<null>> {
  const parsed = parse(suspendInput, input);
  if (!parsed.ok) return parsed.result;
  const ctx = await admin();
  if ("error" in ctx) return ctx.error!;
  const { error } = await ctx.supabase
    .from("profile_private")
    .update({ suspended: parsed.data.suspended })
    .eq("user_id", parsed.data.userId)
    .select("user_id")
    .single();
  if (error) return fromDbError(error);
  revalidatePath("/admin/users");
  return ok(null);
}

const reviewInput = z
  .object({
    courseId: z.uuid(),
    decision: z.enum(["publish", "return", "archive", "restore"]),
    note: z.string().trim().max(2000, "Keep the note under 2,000 characters.").optional().default(""),
  })
  .refine((v) => v.decision !== "return" || v.note.length > 0, { path: ["note"], message: "Tell the instructor what to change." });

/** publish: in review → live. return: back to draft with a note. archive: hide from the catalog. restore: archived → live. */
export async function reviewCourse(input: z.input<typeof reviewInput>): Promise<ActionResult<null>> {
  const parsed = parse(reviewInput, input);
  if (!parsed.ok) return parsed.result;
  const ctx = await admin();
  if ("error" in ctx) return ctx.error!;
  const { courseId, decision, note } = parsed.data;
  const status = ({ publish: "published", return: "draft", archive: "archived", restore: "published" } as const)[decision];
  const { data, error } = await ctx.supabase
    .from("courses")
    .update({ status, review_note: note || null })
    .eq("id", courseId)
    .select("slug")
    .single();
  if (error) return fromDbError(error);
  revalidatePath("/admin/courses");
  revalidatePath("/courses");
  revalidatePath(`/courses/${data.slug}`);
  return ok(null);
}

const applicationInput = z
  .object({
    applicationId: z.uuid(),
    decision: z.enum(["approved", "declined"]),
    note: z.string().trim().max(1000, "Keep the note under 1,000 characters.").optional().default(""),
  })
  .refine((v) => v.decision !== "declined" || v.note.length > 0, { path: ["note"], message: "Tell the applicant why, so they can reapply." });

/** Approving makes the applicant an instructor (database trigger) and notifies them. */
export async function decideApplication(input: z.input<typeof applicationInput>): Promise<ActionResult<null>> {
  const parsed = parse(applicationInput, input);
  if (!parsed.ok) return parsed.result;
  const ctx = await admin();
  if ("error" in ctx) return ctx.error!;
  const { error } = await ctx.supabase
    .from("instructor_applications")
    .update({ status: parsed.data.decision, note: parsed.data.note || null })
    .eq("id", parsed.data.applicationId)
    .select("id")
    .single();
  if (error) return fromDbError(error);
  revalidatePath("/admin/applications");
  revalidatePath("/admin/users");
  return ok(null);
}
