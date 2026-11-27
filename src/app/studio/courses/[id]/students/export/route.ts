import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

// CSV of a course's roster (PRD P-20). RLS limits rows to the course owner or an admin; others get an empty 404.
export async function GET(_request: NextRequest, ctx: RouteContext<"/studio/courses/[id]/students/export">) {
  const { id } = await ctx.params;
  const user = await getCurrentUser();
  if (!user) return new NextResponse("Log in to export this roster.", { status: 401 });

  const supabase = await createClient();
  const { data: course } = await supabase.from("courses").select("slug, instructor_id").eq("id", id).maybeSingle();
  if (!course || (course.instructor_id !== user.id && user.role !== "admin")) {
    return new NextResponse("Course not found.", { status: 404 });
  }

  const [{ data: enrollments }, { data: lessons }, { data: progress }, { data: attempts }] = await Promise.all([
    supabase.from("enrollments").select("user_id, created_at, completed_at, profiles(full_name)").eq("course_id", id).order("created_at"),
    supabase.from("lessons").select("id").eq("course_id", id),
    supabase.from("lesson_progress").select("user_id, status, updated_at").eq("course_id", id),
    supabase.from("quiz_attempts").select("user_id, score").eq("course_id", id),
  ]);
  const total = lessons?.length ?? 0;

  const rows = (enrollments ?? []).map((e) => {
    const mine = (progress ?? []).filter((p) => p.user_id === e.user_id);
    const done = mine.filter((p) => p.status === "completed").length;
    const lastActive = mine.reduce<string | null>((max, p) => (!max || p.updated_at > max ? p.updated_at : max), null);
    const scores = (attempts ?? []).filter((a) => a.user_id === e.user_id).map((a) => a.score);
    return [
      e.profiles?.full_name ?? "",
      e.created_at.slice(0, 10),
      total ? Math.round((100 * done) / total) : 0,
      lastActive?.slice(0, 10) ?? "",
      scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : "",
      e.completed_at?.slice(0, 10) ?? "",
    ];
  });

  // Quote every field and neutralise spreadsheet formulas (names are user input).
  const cell = (v: string | number) => {
    const s = String(v);
    return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
  };
  const header = ["Learner", "Enrolled", "Progress %", "Last active", "Quiz average", "Completed"];
  const csv = [header, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");

  return new NextResponse(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="${course.slug}-roster.csv"`,
      "cache-control": "private, no-store",
    },
  });
}
