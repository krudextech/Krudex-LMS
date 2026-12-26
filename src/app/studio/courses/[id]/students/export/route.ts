import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/** The API returns at most 1,000 rows per request. */
const BATCH = 1000;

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

  const rows: (string | number)[][] = [];
  for (let offset = 0; ; offset += BATCH) {
    const { data, error } = await supabase.rpc("course_roster", { p_course_id: id, p_sort: "name", p_limit: BATCH, p_offset: offset });
    if (error) return new NextResponse("The roster could not be loaded. Try again in a moment.", { status: 500 });
    for (const l of data) {
      rows.push([l.full_name, l.enrolled_at.slice(0, 10), l.progress, l.last_active?.slice(0, 10) ?? "", l.quiz_average ?? "", l.completed_at?.slice(0, 10) ?? ""]);
    }
    if (data.length < BATCH) break;
  }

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
