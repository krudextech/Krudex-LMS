// Loads the demo data in scripts/seed-data.ts into the local Supabase stack.
// Run: pnpm seed   (reads .env.local). Safe to re-run: seed courses and users are deleted and recreated.
// Run: pnpm seed --add <course key>...   adds only those courses, deletes nothing and leaves accounts alone.
// Uses the service-role key, so RLS is bypassed but every trigger (completion, certificates, notifications) still runs.
import { existsSync, readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import type { Database, Json } from "../src/lib/database.types";
import { mp4DurationSec } from "./mp4-duration";
import * as data from "./seed-data";

const env = (name: string): string => {
  const value = process.env[name];
  if (!value) throw new Error(`Missing ${name}. Copy .env.example to .env.local and fill it from \`pnpm exec supabase status -o env\`.`);
  return value;
};

/** Whole seconds of a file in scripts/sample-media/. */
function videoSeconds(file: string): number {
  const sec = mp4DurationSec(readFileSync(new URL(`./sample-media/${file}`, import.meta.url)));
  if (sec === null) throw new Error(`Cannot read the length of sample-media/${file}`);
  return Math.round(sec);
}

const url = env("NEXT_PUBLIC_SUPABASE_URL");
// A hosted project can be seeded only by naming its exact URL in SEED_ALLOW_REMOTE (deliberate, one project at a time).
if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(url) && process.env.SEED_ALLOW_REMOTE !== url) {
  throw new Error(`Refusing to seed ${url}: seeding deletes data. Set SEED_ALLOW_REMOTE=${url} to seed this hosted project on purpose.`);
}
const db = createClient<Database>(url, env("SUPABASE_SERVICE_ROLE_KEY"), {
  auth: { persistSession: false, autoRefreshToken: false },
});
const password = env("SEED_PASSWORD");
const addAt = process.argv.indexOf("--add");
/** Course keys to add to a database that is already seeded; null = reload everything. */
const addKeys = addAt < 0 ? null : process.argv.slice(addAt + 1);
if (addKeys) {
  const unknown = addKeys.filter((k) => !data.courses.some((c) => c.key === k));
  if (!addKeys.length || unknown.length) throw new Error(`--add needs course keys from: ${data.courses.map((c) => c.key).join(", ")}`);
}

type Result = { data: unknown; error: { message: string } | null };
// Supabase results are unions of a success branch (error: null) and a failure branch; return the success data.
function must<R extends Result>(res: R, what: string): NonNullable<Extract<R, { error: null }>["data"]> {
  if (res.error) throw new Error(`${what}: ${res.error.message}`);
  if (res.data === null || res.data === undefined) throw new Error(`${what}: no data returned`);
  return res.data as NonNullable<Extract<R, { error: null }>["data"]>;
}
function ok(res: { error: { message: string } | null }, what: string): void {
  if (res.error) throw new Error(`${what}: ${res.error.message}`);
}
const daysAgo = (d: number) => new Date(Date.now() - d * 86_400_000).toISOString();

async function wipe() {
  const slugs = data.courses.map((c) => c.slug);
  const emails = new Set(data.users.map((u) => u.email));
  const seedUserIds: string[] = [];
  for (let page = 1; ; page++) {
    const { users } = must(await db.auth.admin.listUsers({ page, perPage: 1000 }), "list users");
    // Also the throwaway accounts the signup E2E journey creates (e2e+<timestamp>@example.com).
    for (const u of users) if (u.email && (emails.has(u.email) || /^e2e\+.*@example\.com$/.test(u.email))) seedUserIds.push(u.id);
    if (users.length < 1000) break;
  }

  // Seed courses plus any course a seed instructor created since (e.g. in E2E runs): courses.instructor_id is
  // ON DELETE RESTRICT, so they must go before the users. Uploaded files go first (folder = course id).
  const { data: bySlug } = await db.from("courses").select("id").in("slug", slugs);
  const { data: byOwner } = seedUserIds.length
    ? await db.from("courses").select("id").in("instructor_id", seedUserIds)
    : { data: [] as { id: string }[] };
  const old = [...new Map([...(bySlug ?? []), ...(byOwner ?? [])].map((c) => [c.id, c])).values()];
  for (const { id } of old) {
    const { data: lessonDirs } = await db.storage.from("course-media").list(id);
    for (const dir of lessonDirs ?? []) {
      const { data: files } = await db.storage.from("course-media").list(`${id}/${dir.name}`);
      const paths = (files ?? []).map((f) => `${id}/${dir.name}/${f.name}`);
      if (paths.length) ok(await db.storage.from("course-media").remove(paths), `remove media ${id}`);
    }
  }
  if (old.length) ok(await db.from("courses").delete().in("id", old.map((c) => c.id)), "delete seed courses");

  for (const id of seedUserIds) ok(await db.auth.admin.deleteUser(id), `delete user ${id}`);

  // Contact messages outlive their sender's account, and old ones count toward the daily limit per address.
  ok(await db.from("support_messages").delete().like("email", "%@example.com"), "delete demo messages");
}

/** Stops before anything is deleted if a file the seed uploads is missing. */
function checkMedia() {
  const files = data.courses.flatMap((c) => c.modules.flatMap((m) => m.lessons.flatMap((l) => l.videoFile ?? [])));
  const missing = [...new Set(files)].filter((f) => !existsSync(new URL(`./sample-media/${f}`, import.meta.url)));
  if (missing.length) throw new Error(`Nothing was changed. Missing from scripts/sample-media/: ${missing.join(", ")}`);
}

async function seed() {
  checkMedia();
  if (addKeys) {
    const slugs = data.courses.filter((c) => addKeys.includes(c.key)).map((c) => c.slug);
    const there = must(await db.from("courses").select("slug").in("slug", slugs), "find courses");
    if (there.length) throw new Error(`already loaded: ${there.map((c) => c.slug).join(", ")}`);
  } else {
    await wipe();
  }

  // Categories (upsert keeps ids stable across re-runs).
  const cats = must(
    await db.from("categories").upsert(data.categories, { onConflict: "slug" }).select("id, slug"),
    "upsert categories",
  );
  const categoryId = new Map(cats.map((c) => [c.slug, c.id]));

  // Users: the auth trigger creates profiles + profile_private; we then fill them in.
  const userId = new Map<string, string>();
  if (addKeys) {
    const { users } = must(await db.auth.admin.listUsers({ perPage: 1000 }), "list users");
    for (const u of data.users) {
      const found = users.find((x) => x.email === u.email);
      if (found) userId.set(u.key, found.id);
    }
  }
  for (const [i, u] of addKeys ? [] : data.users.entries()) {
    const created = must(
      await db.auth.admin.createUser({
        email: u.email,
        password,
        email_confirm: true,
        user_metadata: { full_name: u.fullName },
      }),
      `create user ${u.email}`,
    );
    const id = created.user.id;
    userId.set(u.key, id);
    ok(
      await db.from("profiles").update({ role: u.role, bio: u.bio ?? null, created_at: daysAgo(90 - i * 4) }).eq("id", id),
      `profile ${u.key}`,
    );
    ok(
      await db
        .from("profile_private")
        .update({
          interests: (u.interests ?? []).map((slug) => categoryId.get(slug) ?? fail(`unknown category ${slug}`)),
          weekly_goal_min: u.weeklyGoalMin ?? null,
          onboarded_at: u.onboarded === false ? null : daysAgo(85 - i * 4),
        })
        .eq("user_id", id),
      `private profile ${u.key}`,
    );
  }
  const uid = (key: string) => userId.get(key) ?? fail(`unknown user ${key}`);

  // Courses, curriculum, content, quizzes.
  const courseId = new Map<string, string>();
  const lessonId = new Map<string, string>();
  const lessonKind = new Map<string, string>();
  const curriculum = new Map<string, string[]>(); // course key -> lesson keys in order
  // The Animation tab plays a video, so an exercise whose cartoon is not recorded yet gets no link.
  const animationFor = (key?: string) => {
    if (!key) return null;
    const id = lessonId.get(key) ?? fail(`unknown animation ${key}`);
    return lessonKind.get(key) === "video" ? id : null;
  };
  for (const [i, c] of data.courses.entries()) {
    if (addKeys && !addKeys.includes(c.key)) continue;
    const course = must(
      await db
        .from("courses")
        .insert({
          instructor_id: uid(c.instructor),
          category_id: categoryId.get(c.category) ?? fail(`unknown category ${c.category}`),
          slug: c.slug,
          title: c.title,
          subtitle: c.subtitle,
          summary: c.summary,
          outcomes: c.outcomes,
          level: c.level,
          status: c.status,
          review_note: c.reviewNote ?? null,
          cover_seed: 1009 * (i + 1),
          published_at: c.status === "published" || c.status === "archived" ? daysAgo(60 - i * 6) : null,
          created_at: daysAgo(75 - i * 6),
        })
        .select("id")
        .single(),
      `course ${c.slug}`,
    );
    courseId.set(c.key, course.id);
    const order: string[] = [];

    for (const [mi, m] of c.modules.entries()) {
      const mod = must(
        await db.from("modules").insert({ course_id: course.id, title: m.title, position: mi }).select("id").single(),
        `module ${c.slug}/${m.title}`,
      );
      for (const [li, l] of m.lessons.entries()) {
        const lesson = must(
          await db
            .from("lessons")
            .insert({
              module_id: mod.id,
              course_id: course.id, // overwritten by trigger; required by the generated insert type
              title: l.title,
              kind: l.kind,
              position: li,
              // A lesson with a sample video shows that clip's real length, not the planned one.
              duration_sec: l.videoFile ? videoSeconds(l.videoFile) : l.durationSec,
              is_preview: l.isPreview ?? false,
              pass_score: l.passScore ?? null,
              max_attempts: l.maxAttempts ?? 0,
              due_after_days: l.dueAfterDays ?? null,
            })
            .select("id")
            .single(),
          `lesson ${l.key}`,
        );
        lessonId.set(l.key, lesson.id);
        lessonKind.set(l.key, l.kind);
        order.push(l.key);
        let videoPath: string | null = null;
        if (l.videoFile) {
          videoPath = `${course.id}/${lesson.id}/${l.videoFile}`;
          const file = readFileSync(new URL(`./sample-media/${l.videoFile}`, import.meta.url));
          ok(
            await db.storage.from("course-media").upload(videoPath, file, { contentType: "video/mp4", upsert: true }),
            `upload video ${l.key}`,
          );
        }
        ok(
          await db.from("lesson_content").insert({ lesson_id: lesson.id, body_md: l.bodyMd ?? null, video_url: l.videoUrl ?? null, video_path: videoPath }),
          `content ${l.key}`,
        );
        if (l.code) {
          const { code } = l;
          ok(
            await db.from("code_exercises").insert({
              lesson_id: lesson.id,
              entry: code.entry,
              arg_types: code.argTypes,
              return_type: code.returnType,
              compare: code.compare,
              starter: code.starter,
              solution: code.solution,
              tests: code.tests as Json[],
              hints: code.hints,
              difficulty: code.difficulty ?? null,
              // A module's animation comes before its exercises, so its lesson already exists.
              video_lesson_id: animationFor(code.videoLesson),
            }),
            `exercise ${l.key}`,
          );
        }
        for (const [qi, q] of (l.questions ?? []).entries()) {
          const question = must(
            await db
              .from("quiz_questions")
              .insert({ lesson_id: lesson.id, position: qi, prompt: q.prompt, kind: q.kind, options: q.options, explanation: q.explanation })
              .select("id")
              .single(),
            `question ${l.key}#${qi}`,
          );
          ok(await db.from("quiz_keys").insert({ question_id: question.id, correct_ids: q.correct }), `key ${l.key}#${qi}`);
        }
      }
    }
    curriculum.set(c.key, order);
  }
  if (addKeys) {
    console.log(`Added ${[...curriculum].map(([key, lessons]) => `${key} (${lessons.length} lessons)`).join(", ")}`);
    return;
  }
  const exercise = new Map(data.courses.flatMap((c) => c.modules.flatMap((m) => m.lessons.flatMap((l) => (l.code ? [[l.key, l.code.solution.javascript] as const] : [])))));
  const lid = (key: string) => lessonId.get(key) ?? fail(`unknown lesson ${key}`);

  // Enrollments and progress, walking each curriculum in order so the completion trigger fires naturally.
  const submissionFor = new Map(data.submissions.map((s) => [`${s.user}|${s.lesson}`, s]));
  for (const [i, e] of data.enrollments.entries()) {
    const user = uid(e.user);
    const course = courseId.get(e.course) ?? fail(`unknown course ${e.course}`);
    const order = curriculum.get(e.course)!;
    const done = e.completedLessons === "all" ? order.length : Math.min(e.completedLessons, order.length);
    ok(await db.from("enrollments").insert({ user_id: user, course_id: course, created_at: daysAgo(40 - (i % 30)) }), `enroll ${e.user}`);

    for (const key of order.slice(0, done)) {
      const kind = lessonKind.get(key);
      if (kind === "quiz") {
        ok(
          await db.from("quiz_attempts").insert({ user_id: user, lesson_id: lid(key), course_id: course, answers: {}, score: 80 + (i % 3) * 10, passed: true }),
          `attempt ${e.user}/${key}`,
        );
      }
      if (kind === "assignment") {
        const s = submissionFor.get(`${e.user}|${key}`) ?? fail(`enrollment ${e.user}/${e.course} covers assignment ${key} but has no submission in seed-data`);
        ok(await db.from("submissions").insert({ user_id: user, lesson_id: lid(key), course_id: course, body_text: s.bodyText }), `submit ${e.user}/${key}`);
        continue; // the submission trigger completes the lesson
      }
      const solution = exercise.get(key);
      if (solution) {
        ok(
          await db.from("code_drafts").insert({ user_id: user, lesson_id: lid(key), course_id: course, language: "javascript", code: solution, solved_at: new Date().toISOString() }),
          `solve ${e.user}/${key}`,
        );
        continue; // the solved trigger completes the lesson
      }
      ok(
        await db.from("lesson_progress").upsert({ user_id: user, lesson_id: lid(key), course_id: course, status: "completed" }),
        `progress ${e.user}/${key}`,
      );
    }

    const next = order[done];
    if (next) {
      if (lessonKind.get(next) === "quiz" && done > 0) {
        // Learners who stopped right before a quiz have one failed try, so attempts and scores look real.
        ok(
          await db.from("quiz_attempts").insert({ user_id: user, lesson_id: lid(next), course_id: course, answers: {}, score: 50, passed: false }),
          `failed attempt ${e.user}/${next}`,
        );
      } else if (lessonKind.get(next) === "video" && e.lastPositionSec) {
        ok(
          await db.from("lesson_progress").insert({ user_id: user, lesson_id: lid(next), course_id: course, position_sec: e.lastPositionSec }),
          `in-progress ${e.user}/${next}`,
        );
      }
    }
    const last = next ?? order[order.length - 1];
    if (done > 0 && last) {
      ok(await db.from("enrollments").update({ last_lesson_id: lid(last) }).eq("user_id", user).eq("course_id", course), `resume ${e.user}`);
    }
  }

  // Grades (the grading trigger notifies the learner).
  for (const s of data.submissions.filter((x) => x.grade !== undefined)) {
    const course = data.courses.find((c) => c.modules.some((m) => m.lessons.some((l) => l.key === s.lesson)))!;
    ok(
      await db
        .from("submissions")
        .update({ grade: s.grade, feedback: s.feedback ?? null, graded_by: uid(course.instructor) })
        .eq("user_id", uid(s.user))
        .eq("lesson_id", lid(s.lesson)),
      `grade ${s.user}/${s.lesson}`,
    );
  }

  for (const n of data.notes) {
    ok(await db.from("notes").insert({ user_id: uid(n.user), lesson_id: lid(n.lesson), body: n.body, position_sec: n.positionSec ?? null }), `note ${n.user}`);
  }
  for (const r of data.reviews) {
    ok(await db.from("reviews").insert({ user_id: uid(r.user), course_id: courseId.get(r.course) ?? fail(`unknown course ${r.course}`), rating: r.rating, body: r.body }), `review ${r.user}`);
  }
  for (const q of data.questions) {
    const course = data.courses.find((c) => c.modules.some((m) => m.lessons.some((l) => l.key === q.lesson))) ?? fail(`unknown lesson ${q.lesson}`);
    const question = must(
      await db.from("questions").insert({ user_id: uid(q.user), lesson_id: lid(q.lesson), course_id: courseId.get(course.key)!, title: q.title, body: q.body }).select("id").single(),
      `question ${q.title}`,
    );
    for (const r of q.replies) ok(await db.from("replies").insert({ question_id: question.id, user_id: uid(r.user), body: r.body }), `reply ${r.user}`);
    if (q.resolved) ok(await db.from("questions").update({ resolved: true }).eq("id", question.id), `resolve ${q.title}`);
  }
  for (const a of data.announcements) {
    ok(await db.from("announcements").insert({ course_id: courseId.get(a.course) ?? fail(`unknown course ${a.course}`), title: a.title, body: a.body }), `announcement ${a.title}`);
  }
  for (const a of data.applications) {
    ok(
      await db.from("instructor_applications").insert({ user_id: uid(a.user), headline: a.headline, expertise: a.expertise, sample_url: a.sampleUrl ?? null }),
      `application ${a.user}`,
    );
  }
  for (const u of data.users.filter((x) => x.suspended)) {
    ok(await db.from("profile_private").update({ suspended: true }).eq("user_id", uid(u.key)), `suspend ${u.key}`);
  }

  // The seed's own role changes and suspensions (service role) and rows from deleted demo/test users have no actor; drop
  // only those, so a deliberate hosted seed never wipes real admin history.
  ok(await db.from("audit_log").delete().is("actor_id", null), "clear actorless audit rows");

  // Summary from the database, not from the input, so it proves the triggers ran.
  const count = async (table: "enrollments" | "certificates" | "notifications" | "lesson_progress" | "quiz_attempts" | "submissions") =>
    (await db.from(table).select("*", { count: "exact", head: true })).count ?? 0;
  console.log("Seeded:", {
    users: data.users.length,
    courses: data.courses.length,
    lessons: lessonId.size,
    enrollments: await count("enrollments"),
    progressRows: await count("lesson_progress"),
    quizAttempts: await count("quiz_attempts"),
    submissions: await count("submissions"),
    certificates: await count("certificates"),
    notifications: await count("notifications"),
  });
  console.log("\nDemo accounts (password = SEED_PASSWORD in .env.local):");
  for (const u of data.users) console.log(`  ${u.role.padEnd(10)} ${u.email}${u.suspended ? "  (suspended)" : ""}${u.onboarded === false ? "  (not onboarded)" : ""}`);
}

function fail(message: string): never {
  throw new Error(message);
}

seed().catch((err) => {
  console.error(`Seed failed: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
