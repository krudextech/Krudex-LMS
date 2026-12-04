import { connection } from "next/server";
import { z } from "zod";
import type { Database } from "@/lib/database.types";
import { createClient } from "@/lib/supabase/server";

// Reads cookies through createClient(), so every caller renders inside <Suspense>.
// RLS lets admins read every row; the RPCs below check is_admin() themselves.

type Raw = Record<string, string | string[] | undefined>;
export type CourseStatus = Database["public"]["Enums"]["course_status"];

/** searchParams values can be arrays when a key repeats; take the first. */
const firstValues = (raw: Raw) => Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]));

// ---------------------------------------------------------------- users

export const USERS_PAGE_SIZE = 50;

const userFilters = z.object({
  q: z.string().trim().min(1).max(100).optional().catch(undefined),
  role: z.enum(["learner", "instructor", "admin"]).optional().catch(undefined),
  status: z.enum(["active", "suspended"]).optional().catch(undefined),
  page: z.coerce.number().int().min(1).max(10000).catch(1),
});
export type UserFilters = z.infer<typeof userFilters>;

/** Anything malformed falls back to "not set", so a hand-edited URL never errors. */
export const parseUserFilters = (raw: Raw): UserFilters => userFilters.parse(firstValues(raw));

export async function getUsers(f: UserFilters) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_list_users", {
    p_search: f.q,
    p_role: f.role,
    p_suspended: f.status === undefined ? undefined : f.status === "suspended",
    p_limit: USERS_PAGE_SIZE,
    p_offset: (f.page - 1) * USERS_PAGE_SIZE,
  });
  if (error) throw new Error(`Could not load users: ${error.message}`);
  const total = data[0]?.total_count ?? 0;
  return {
    users: data,
    total,
    pageCount: Math.max(1, Math.ceil(total / USERS_PAGE_SIZE)),
    outOfRange: data.length === 0 && f.page > 1,
  };
}

// ---------------------------------------------------------------- courses

export const COURSES_PAGE_SIZE = 50;
export const COURSE_TABS = [
  { value: "in_review", label: "In review" },
  { value: "published", label: "Published" },
  { value: "archived", label: "Archived" },
  { value: "draft", label: "Drafts" },
] as const satisfies readonly { value: CourseStatus; label: string }[];

const courseParams = z.object({
  tab: z.enum(["in_review", "published", "archived", "draft"]).catch("in_review"),
  page: z.coerce.number().int().min(1).max(10000).catch(1),
});
export type CourseParams = z.infer<typeof courseParams>;
export const parseCourseParams = (raw: Raw): CourseParams => courseParams.parse(firstValues(raw));

export async function getCourseTabCounts(): Promise<Record<CourseStatus, number>> {
  const supabase = await createClient();
  const results = await Promise.all(
    COURSE_TABS.map((t) => supabase.from("courses").select("id", { count: "exact", head: true }).eq("status", t.value)),
  );
  const counts = {} as Record<CourseStatus, number>;
  results.forEach((r, i) => {
    if (r.error) throw new Error(`Could not count courses: ${r.error.message}`);
    counts[COURSE_TABS[i].value] = r.count ?? 0;
  });
  return counts;
}

export async function getModerationCourses({ tab, page }: CourseParams) {
  const supabase = await createClient();
  const from = (page - 1) * COURSES_PAGE_SIZE;
  const { data, error, count } = await supabase
    .from("courses")
    .select(
      "id, slug, title, status, cover_path, cover_seed, updated_at, review_note, category:categories(name), instructor:profiles!courses_instructor_id_fkey(full_name), lessons(count)",
      { count: "exact" },
    )
    .eq("status", tab)
    // The oldest submission waits longest, so it goes first.
    .order("updated_at", { ascending: tab === "in_review" })
    .range(from, from + COURSES_PAGE_SIZE - 1);
  if (error) throw new Error(`Could not load courses: ${error.message}`);
  const total = count ?? 0;
  return {
    courses: data.map((c) => ({
      id: c.id,
      slug: c.slug,
      title: c.title,
      status: c.status,
      coverPath: c.cover_path,
      coverSeed: c.cover_seed,
      updatedAt: c.updated_at,
      reviewNote: c.review_note,
      categoryName: c.category?.name ?? null,
      instructorName: c.instructor?.full_name ?? "Unknown instructor",
      lessonCount: c.lessons[0]?.count ?? 0,
    })),
    total,
    pageCount: Math.max(1, Math.ceil(total / COURSES_PAGE_SIZE)),
    outOfRange: data.length === 0 && page > 1,
  };
}

// ---------------------------------------------------------------- applications

export async function getApplications() {
  const supabase = await createClient();
  const columns = "id, user_id, headline, expertise, sample_url, note, created_at, decided_at, applicant:profiles!instructor_applications_user_id_fkey(full_name)";
  const [pending, decided] = await Promise.all([
    supabase.from("instructor_applications").select(columns).eq("status", "pending").order("created_at", { ascending: true }).limit(100),
    supabase
      .from("instructor_applications")
      .select(`${columns}, status, decider:profiles!instructor_applications_decided_by_fkey(full_name)`)
      .neq("status", "pending")
      .order("decided_at", { ascending: false })
      .limit(20),
  ]);
  if (pending.error) throw new Error(`Could not load applications: ${pending.error.message}`);
  if (decided.error) throw new Error(`Could not load decided applications: ${decided.error.message}`);

  // shortcut: emails live in auth.users and only admin_list_users exposes them; it can't filter by id, so look each
  // applicant up by name. Fine for a short pending queue; add an id filter to the RPC if the queue grows large.
  const emails = new Map<string, string>();
  const names = new Map(pending.data.map((a) => [a.user_id, a.applicant?.full_name ?? ""]));
  await Promise.all(
    [...names].map(async ([id, name]) => {
      if (!name) return;
      const { data } = await supabase.rpc("admin_list_users", { p_search: name, p_limit: 200 });
      const match = data?.find((u) => u.id === id);
      if (match) emails.set(id, match.email);
    }),
  );

  return {
    pending: pending.data.map((a) => ({
      id: a.id,
      name: a.applicant?.full_name ?? "Unknown applicant",
      email: emails.get(a.user_id) ?? null,
      headline: a.headline,
      expertise: a.expertise,
      sampleUrl: a.sample_url,
      submittedAt: a.created_at,
    })),
    decided: decided.data.map((a) => ({
      id: a.id,
      name: a.applicant?.full_name ?? "Unknown applicant",
      headline: a.headline,
      outcome: a.status as "approved" | "declined",
      note: a.note,
      decidedAt: a.decided_at ?? a.created_at,
      decidedBy: a.decider?.full_name ?? null,
    })),
  };
}

// ---------------------------------------------------------------- reports

export const REPORT_RANGES = {
  "30d": { label: "Last 30 days" },
  "90d": { label: "Last 90 days" },
  "12m": { label: "Last 12 months" },
} as const;
export type ReportRange = keyof typeof REPORT_RANGES;

export const parseReportRange = (raw: Raw): ReportRange => {
  const v = firstValues(raw).range;
  return typeof v === "string" && v in REPORT_RANGES ? (v as ReportRange) : "30d";
};

const report = z.object({
  signups_by_week: z.array(z.object({ week: z.string(), count: z.number() })),
  enrollments: z.number(),
  completions: z.number(),
  active_7d: z.number(),
  active_30d: z.number(),
  top_courses: z.array(z.object({ id: z.string(), title: z.string(), slug: z.string(), status: z.string(), enrollments: z.number(), completions: z.number() })),
});

const isoDay = (d: Date) => d.toISOString().slice(0, 10);

export async function getPlatformReport(range: ReportRange) {
  await connection(); // reads the current time; must be request-time under cacheComponents
  const to = new Date();
  const from = new Date(to);
  if (range === "12m") from.setUTCFullYear(from.getUTCFullYear() - 1);
  else from.setUTCDate(from.getUTCDate() - (range === "30d" ? 30 : 90));

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("platform_report", { p_from: from.toISOString(), p_to: to.toISOString() });
  if (error) throw new Error(`Could not load the report: ${error.message}`);
  const parsed = report.parse(data);

  // The report skips weeks without signups; fill them with zero so the chart's x axis is continuous.
  const byWeek = new Map(parsed.signups_by_week.map((w) => [w.week, w.count]));
  const week = new Date(from);
  week.setUTCDate(week.getUTCDate() - ((week.getUTCDay() + 6) % 7)); // Monday, matching date_trunc('week')
  const signups: { week: string; count: number }[] = [];
  for (; week <= to; week.setUTCDate(week.getUTCDate() + 7)) {
    signups.push({ week: isoDay(week), count: byWeek.get(isoDay(week)) ?? 0 });
  }

  return {
    from: from.toISOString(),
    to: to.toISOString(),
    newLearners: parsed.signups_by_week.reduce((sum, w) => sum + w.count, 0),
    enrollments: parsed.enrollments,
    completions: parsed.completions,
    active7d: parsed.active_7d,
    active30d: parsed.active_30d,
    signups,
    topCourses: parsed.top_courses,
  };
}

export type ActivityEntry = {
  id: string;
  actor: string;
  action: string;
  /** Name of the course or person the action was about, when it can still be found. */
  target: string | null;
  detail: string | null;
  at: string;
};

const ACTION_WORDS: Record<string, string> = {
  role_changed: "changed a user's role",
  suspended: "suspended a user",
  restored: "restored a user",
  application_approved: "approved an instructor application",
  application_declined: "declined an instructor application",
  course_published: "published a course",
  course_draft: "returned a course to its instructor",
  course_archived: "archived a course",
  course_in_review: "moved a course to review",
};

const metaString = (meta: unknown, key: string): string | null => {
  const v = meta && typeof meta === "object" ? (meta as Record<string, unknown>)[key] : null;
  return typeof v === "string" ? v : null;
};

export async function getRecentActivity(limit = 25): Promise<ActivityEntry[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("audit_log")
    .select("id, action, target_table, target_id, meta, created_at, actor:profiles!audit_log_actor_id_fkey(full_name)")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(`Could not load admin activity: ${error.message}`);

  // Applications point at the applicant through meta.user_id; users and courses through target_id.
  const personOf = (r: (typeof data)[number]) =>
    r.target_table === "instructor_applications" ? metaString(r.meta, "user_id") : r.target_table === "courses" ? null : r.target_id;
  const personIds = [...new Set(data.map(personOf).filter((id): id is string => Boolean(id)))];
  const courseIds = [...new Set(data.filter((r) => r.target_table === "courses" && r.target_id).map((r) => r.target_id as string))];
  const [people, courses] = await Promise.all([
    personIds.length ? supabase.from("profiles").select("id, full_name").in("id", personIds) : { data: [], error: null },
    courseIds.length ? supabase.from("courses").select("id, title").in("id", courseIds) : { data: [], error: null },
  ]);
  if (people.error || courses.error) throw new Error("Could not load admin activity targets.");
  const personName = new Map((people.data ?? []).map((p) => [p.id, p.full_name]));
  const courseTitle = new Map((courses.data ?? []).map((c) => [c.id, c.title]));

  return data.map((r) => {
    const restored = r.action === "course_published" && metaString(r.meta, "from") === "archived";
    const role = r.action === "role_changed" ? `${metaString(r.meta, "from")} to ${metaString(r.meta, "to")}` : null;
    const personId = personOf(r);
    return {
      id: r.id,
      actor: r.actor?.full_name ?? "The system",
      action: restored ? "restored an archived course" : (ACTION_WORDS[r.action] ?? r.action.replaceAll("_", " ")),
      target: personId ? (personName.get(personId) ?? null) : r.target_id ? (courseTitle.get(r.target_id) ?? null) : null,
      detail: role,
      at: r.created_at,
    };
  });
}

