"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fail, fromDbError, ok, parse, type ActionResult } from "@/lib/action";
import { activeUser } from "@/lib/active-user";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type Question = {
  id: string;
  title: string;
  body: string;
  authorName: string;
  resolved: boolean;
  replyCount: number;
  createdAt: string;
  /** The author, the course's instructor or an admin: may resolve and delete. */
  canManage: boolean;
};
export type Reply = { id: string; body: string; authorName: string; byInstructor: boolean; createdAt: string; canDelete: boolean };

const id = z.uuid();

/** Questions on one lesson, newest first. RLS limits them to people taking part in the course. */
export async function listQuestions(lessonId: string): Promise<ActionResult<Question[]>> {
  if (!id.safeParse(lessonId).success) return fail("VALIDATION", "Unknown lesson.");
  const user = await getCurrentUser();
  if (!user) return fail("UNAUTHENTICATED", "Your session has ended. Log in again.");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("questions")
    .select("id, title, body, author_name, resolved, reply_count, created_at, user_id, courses(instructor_id)")
    .eq("lesson_id", lessonId)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) return fromDbError(error);
  return ok(
    data.map((q) => ({
      id: q.id,
      title: q.title,
      body: q.body,
      authorName: q.author_name,
      resolved: q.resolved,
      replyCount: q.reply_count,
      createdAt: q.created_at,
      canManage: q.user_id === user.id || q.courses?.instructor_id === user.id || user.role === "admin",
    })),
  );
}

export async function listReplies(questionId: string): Promise<ActionResult<Reply[]>> {
  if (!id.safeParse(questionId).success) return fail("VALIDATION", "Unknown question.");
  const user = await getCurrentUser();
  if (!user) return fail("UNAUTHENTICATED", "Your session has ended. Log in again.");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("replies")
    .select("id, body, author_name, by_instructor, created_at, user_id, questions(courses(instructor_id))")
    .eq("question_id", questionId)
    .order("created_at")
    .limit(200);
  if (error) return fromDbError(error);
  return ok(
    data.map((r) => ({
      id: r.id,
      body: r.body,
      authorName: r.author_name,
      byInstructor: r.by_instructor,
      createdAt: r.created_at,
      canDelete: r.user_id === user.id || r.questions?.courses?.instructor_id === user.id || user.role === "admin",
    })),
  );
}

const askInput = z.object({
  lessonId: id,
  title: z.string().trim().min(5, "Use at least 5 characters.").max(160, "Keep the question under 160 characters."),
  body: z.string().trim().max(5000, "Keep the details under 5,000 characters."),
});

export async function askQuestion(input: z.input<typeof askInput>): Promise<ActionResult<null>> {
  const parsed = parse(askInput, input);
  if (!parsed.ok) return parsed.result;
  const ctx = await activeUser();
  if (!ctx.ok) return ctx;
  const { lessonId, title, body } = parsed.data;
  const { data: lesson } = await ctx.supabase.from("lessons").select("course_id").eq("id", lessonId).maybeSingle();
  if (!lesson) return fail("NOT_FOUND", "This lesson no longer exists.");
  const { error } = await ctx.supabase.from("questions").insert({ user_id: ctx.user.id, lesson_id: lessonId, course_id: lesson.course_id, title, body });
  return error ? fromDbError(error) : ok(null);
}

const replyInput = z.object({ questionId: id, body: z.string().trim().min(1, "Write a reply first.").max(5000, "Keep the reply under 5,000 characters.") });

export async function replyToQuestion(input: z.input<typeof replyInput>): Promise<ActionResult<null>> {
  const parsed = parse(replyInput, input);
  if (!parsed.ok) return parsed.result;
  const ctx = await activeUser();
  if (!ctx.ok) return ctx;
  const { error } = await ctx.supabase.from("replies").insert({ user_id: ctx.user.id, question_id: parsed.data.questionId, body: parsed.data.body });
  if (error) return fromDbError(error);
  revalidatePath("/studio/questions");
  return ok(null);
}

export async function setResolved(questionId: string, resolved: boolean): Promise<ActionResult<null>> {
  if (!id.safeParse(questionId).success) return fail("VALIDATION", "Unknown question.");
  const ctx = await activeUser();
  if (!ctx.ok) return ctx;
  const { data, error } = await ctx.supabase.from("questions").update({ resolved }).eq("id", questionId).select("id").maybeSingle();
  if (error) return fromDbError(error);
  if (!data) return fail("NOT_FOUND", "That question was removed, or you can't change it.");
  revalidatePath("/studio/questions");
  return ok(null);
}

async function remove(table: "questions" | "replies", rowId: string, what: string): Promise<ActionResult<null>> {
  if (!id.safeParse(rowId).success) return fail("VALIDATION", `Unknown ${what}.`);
  const ctx = await activeUser();
  if (!ctx.ok) return ctx;
  const { error, count } = await ctx.supabase.from(table).delete({ count: "exact" }).eq("id", rowId);
  if (error) return fromDbError(error);
  if (!count) return fail("NOT_FOUND", `That ${what} was already removed, or you can't delete it.`);
  revalidatePath("/studio/questions");
  return ok(null);
}
export async function deleteQuestion(questionId: string) {
  return remove("questions", questionId, "question");
}
export async function deleteReply(replyId: string) {
  return remove("replies", replyId, "reply");
}

const reviewInput = z.object({
  courseId: id,
  rating: z.number({ error: "Pick a rating." }).int().min(1, "Pick a rating.").max(5),
  body: z.string().trim().max(2000, "Keep your review under 2,000 characters."),
});

/** Creates or updates the learner's one review of a course. */
export async function saveReview(input: z.input<typeof reviewInput>): Promise<ActionResult<null>> {
  const parsed = parse(reviewInput, input);
  if (!parsed.ok) return parsed.result;
  const ctx = await activeUser();
  if (!ctx.ok) return ctx;
  const { courseId, rating, body } = parsed.data;
  const { error } = await ctx.supabase.from("reviews").upsert({ course_id: courseId, user_id: ctx.user.id, rating, body });
  if (error) return error.code === "42501" ? fail("FORBIDDEN", "Enroll in this course to review it.") : fromDbError(error);
  revalidatePath("/courses", "layout");
  return ok(null);
}

export async function deleteReview(courseId: string, userId: string): Promise<ActionResult<null>> {
  if (!id.safeParse(courseId).success || !id.safeParse(userId).success) return fail("VALIDATION", "Unknown review.");
  const ctx = await activeUser();
  if (!ctx.ok) return ctx;
  const { error, count } = await ctx.supabase.from("reviews").delete({ count: "exact" }).eq("course_id", courseId).eq("user_id", userId);
  if (error) return fromDbError(error);
  if (!count) return fail("NOT_FOUND", "That review was already removed, or you can't delete it.");
  revalidatePath("/courses", "layout");
  return ok(null);
}
