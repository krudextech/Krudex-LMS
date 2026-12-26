# Krudex LMS — Technical Design (v1)

Status: approved plan, 2026-11-27. Product requirements: [PRD.md](PRD.md). Build plan and design system: [../PLAN.md](../PLAN.md).

Package versions are not listed here on purpose: they are recorded from the lockfile when the project is scaffolded (Phase 1) and kept in `AGENTS.md` §1.

## 1. Architecture

```mermaid
flowchart LR
  B[Browser] -- RSC pages / server actions --> N[Next.js app]
  B -- direct upload with signed URL --> S[(Supabase Storage)]
  B -- signed playback URL --> S
  N -- supabase-js as the signed-in user --> P[(Postgres + RLS)]
  N -- auth cookies via @supabase/ssr --> A[Supabase Auth]
  A --> P
  SEED[scripts/seed.ts] -- service role --> P
  SEED -- service role --> A
```

- **One Next.js app (App Router, TypeScript strict).** Server components read data; server actions write it. Route handlers only for `/auth/callback` and Open Graph cover images.
- **Supabase** provides Postgres, Auth, Storage. Locally it runs in Docker through the `supabase` CLI (installed as a devDependency).
- **Every query runs as the signed-in user.** The app never uses the service-role key; only `scripts/seed.ts` does. Row-level security (RLS) is therefore the authorization layer, and route guards are only for UX.
- **Types** are generated from the database (`supabase gen types typescript --local > src/lib/database.types.ts`), so the schema is the single source of types.

## 2. Stack

| Concern | Choice |
|---|---|
| Framework | Next.js App Router, React, TypeScript strict |
| Database / auth / files | Supabase (Postgres, Auth, Storage) |
| DB client | `@supabase/supabase-js`, `@supabase/ssr` |
| Migrations | SQL files in `supabase/migrations/` |
| Validation | Zod |
| Styling | Tailwind CSS v4 over CSS-variable tokens (`src/styles/tokens.css`) |
| Accessible primitives | Radix primitives via shadcn/ui (copied into `src/components/ui`) |
| Icons | Lucide |
| Charts | Recharts |
| Drag and drop | dnd-kit |
| Markdown | react-markdown + rehype-sanitize |
| QR codes | qrcode (SVG output) |
| Tests | Vitest, pgTAP (`supabase test db`), Playwright |
| Lint / format | ESLint (Next config), Prettier |

## 3. Repository layout

```
AGENTS.md, CLAUDE.md, PLAN.md, docs/
.env.example
supabase/config.toml | migrations/ | tests/
scripts/seed.ts
src/proxy.ts
src/app/(marketing) (auth) (app) studio/ admin/
src/features/<domain>/{actions,queries,schemas}.ts + components/
src/components/ui/  src/components/art/
src/lib/supabase/{server,browser,middleware}.ts  src/lib/action.ts  src/lib/database.types.ts
src/styles/tokens.css
e2e/
```

Domains: `catalog, enrollment, player, progress, quiz, assignment, certificate, studio, admin, notifications, profile`.

## 4. Data model

All ids `uuid default gen_random_uuid()`; all tables have `created_at timestamptz not null default now()`; mutable tables also `updated_at` maintained by a `touch_updated_at` trigger.

### 4.1 Enums
`user_role(learner, instructor, admin)` · `course_status(draft, in_review, published, archived)` · `course_level(beginner, intermediate, advanced)` · `lesson_kind(video, article, quiz, assignment, code)` · `progress_status(in_progress, completed)` · `submission_status(submitted, graded)` · `application_status(pending, approved, declined)`

### 4.2 ERD

```mermaid
erDiagram
  profiles ||--o{ instructor_applications : submits
  profiles ||--o{ courses : teaches
  categories ||--o{ courses : groups
  courses ||--o{ modules : has
  modules ||--o{ lessons : has
  lessons ||--|| lesson_content : body
  lessons ||--o{ lesson_resources : attaches
  lessons ||--o{ quiz_questions : asks
  quiz_questions ||--|| quiz_keys : "answer key"
  profiles ||--o{ enrollments : holds
  courses ||--o{ enrollments : has
  profiles ||--o{ lesson_progress : tracks
  lessons ||--o{ lesson_progress : tracked
  profiles ||--o{ notes : writes
  profiles ||--o{ quiz_attempts : makes
  profiles ||--o{ submissions : submits
  lessons ||--o{ submissions : receives
  profiles ||--o{ certificates : earns
  courses ||--o{ certificates : awards
  profiles ||--o{ notifications : receives
  profiles ||--o{ audit_log : acts
```

### 4.3 Tables

| Table | Columns | Constraints and indexes |
|---|---|---|
| `profiles` (public) | `id` (= `auth.users.id`), `full_name text not null`, `avatar_path`, `bio`, `role user_role default 'learner'` | PK `id` FK `auth.users` on delete cascade; row created by `handle_new_user` trigger; readable by everyone |
| `profile_private` | `user_id` PK/FK, `interests uuid[]`, `weekly_goal_min int`, `onboarded_at`, `suspended bool`, `suspended_at` | Readable by the user and admins only. Split from `profiles` because RLS is per row, not per column |
| `instructor_applications` | `id`, `user_id`, `headline`, `expertise`, `sample_url`, `status`, `decided_by`, `decided_at`, `note` | unique (`user_id`) where `status='pending'` |
| `categories` | `id`, `slug`, `name`, `glyph` | unique `slug` |
| `courses` | `id`, `instructor_id`, `category_id`, `slug`, `title`, `subtitle`, `summary`, `outcomes text[]`, `level`, `cover_path`, `cover_seed int`, `status default 'draft'`, `review_note`, `published_at`, `enrollment_count int` (trigger-maintained, because visitors cannot read `enrollments`), `search tsvector generated always as (...) stored` | unique `slug`; index (`status`, `published_at desc`); GIN (`search`); index `instructor_id` |
| `modules` | `id`, `course_id`, `title`, `position int` | unique (`course_id`, `position`) deferrable initially deferred |
| `lessons` | `id`, `module_id`, `course_id`, `title`, `kind`, `position`, `duration_sec int default 0`, `is_preview bool default false`, `pass_score int` (quiz, 0–100), `max_attempts int default 0` (0 = unlimited) | unique (`module_id`, `position`) deferrable; index `course_id`; trigger keeps `course_id` equal to the module's course |
| `lesson_content` | `lesson_id` PK/FK, `body_md`, `video_path` (uploaded file), `video_url` (https: YouTube/Vimeo page or a direct MP4/WebM file) | split from `lessons` so syllabus is public while content is gated |
| `lesson_resources` | `id`, `lesson_id`, `name`, `file_path`, `size_bytes` | index `lesson_id` |
| `quiz_questions` | `id`, `lesson_id`, `position`, `prompt`, `kind` (`single`/`multi`/`true_false` check), `options jsonb` (`[{id, text}]`), `explanation` | index `lesson_id` |
| `quiz_keys` | `question_id` PK/FK, `correct_ids text[] not null` | never readable by learners |
| `enrollments` | `id`, `user_id`, `course_id`, `last_lesson_id`, `completed_at` | unique (`user_id`, `course_id`); index `course_id` |
| `lesson_progress` | `user_id`, `lesson_id`, `course_id`, `status`, `position_sec int default 0`, `completed_at`, `updated_at` | PK (`user_id`, `lesson_id`); index (`course_id`, `user_id`) |
| `notes` | `id`, `user_id`, `lesson_id`, `body` (check length 1–2000), `position_sec` | index (`user_id`, `lesson_id`) |
| `quiz_attempts` | `id`, `user_id`, `lesson_id`, `answers jsonb`, `score int`, `passed bool` | index (`user_id`, `lesson_id`) |
| `submissions` | `id`, `user_id`, `lesson_id`, `course_id`, `body_text`, `file_path`, `status default 'submitted'`, `grade int check (grade between 0 and 100)`, `feedback`, `graded_by`, `graded_at` | unique (`user_id`, `lesson_id`); check `body_text` or `file_path` present |
| `certificates` | `id`, `user_id`, `course_id`, `code text` (10-char url-safe), `issued_at`, `learner_name`, `course_title`, `instructor_name` (stamped when issued) | unique (`user_id`, `course_id`); unique `code` |
| `notifications` | `id`, `user_id`, `kind`, `title`, `body`, `link`, `read_at` | index (`user_id`, `read_at`, `created_at desc`) |
| `code_exercises` | `lesson_id` PK/FK, `entry` (function name), `arg_types[]`, `return_type` (`json`/`list`/`tree`), `compare` (`exact`/`unordered`/`unordered_deep`), `starter jsonb`, `solution jsonb` (per language), `tests jsonb` (1–50), `hints[]`, `difficulty` (`Easy`/`Medium`/`Hard`, optional), `video_lesson_id` | gated like `lesson_content`. Tests and solution are readable by enrolled learners on purpose: grading happens in the browser. Two FKs to `lessons`, so embeds name `code_exercises_lesson_id_fkey` |
| `code_drafts` | `user_id`, `lesson_id`, `language`, `course_id`, `code`, `solved_at` | PK (`user_id`, `lesson_id`, `language`); `solved_at` never clears |
| `saved_courses`, `bookmarks` | `user_id` + `course_id` / `lesson_id` | composite PK |
| `questions`, `replies` | author, `author_name` (stamped by trigger, because learner profiles are private), text; `resolved`, `reply_count`; `by_instructor` | authors cannot edit text after posting |
| `announcements` | `course_id`, `title`, `body` | index (`course_id`, `created_at desc`) |
| `reviews` | `course_id`, `user_id`, `author_name`, `rating` 1–5, `body` | PK (`course_id`, `user_id`); maintains `courses.rating_avg` / `rating_count` |
| planning columns | `lessons.due_after_days` (1–365, from enrollment), `enrollments.target_date`, `profile_private.study_days` (ISO weekdays) | dates are UTC calendar days |
| `support_messages` | `id`, `user_id` (null for visitors), `name`, `email`, `topic` (check), `body` (10–4,000 characters), `closed_at`, `closed_by` | written only through RPCs; index (`created_at`) where open, (`lower(email)`, `created_at`) |
| `audit_log` | `id`, `actor_id`, `action`, `target_table`, `target_id`, `meta jsonb` | insert only through triggers/RPCs; admin read |

**View** `course_cards` (`security_invoker = true`): course columns + instructor name + lesson count + total duration + enrollment count. Used by catalog and dashboard.

### 4.4 Functions and triggers

| Name | Kind | Purpose |
|---|---|---|
| `is_admin()`, `is_active()`, `is_instructor()`, `owns_course(uuid)`, `owns_lesson(uuid)`, `is_enrolled(uuid)`, `can_view_course(uuid)`, `can_view_lesson_content(uuid)` | `stable security definer`, `search_path = ''` | Building blocks for policies |
| `is_privileged()` | `stable`, **not** definer | True for service role, migrations, definer functions (any `current_user` other than `anon`/`authenticated`) or an admin. Guards use it to let trusted code through |
| `path_uuid(text)` | immutable | Safe uuid parse of a storage path segment |
| `handle_new_user` | trigger on `auth.users` insert | Create `profiles` + `profile_private` rows from signup metadata |
| `guard_profiles`, `guard_profile_private` | before update | Only admins change `role` / `suspended`; nobody demotes or suspends themself |
| `guard_courses` | before insert/update on `courses` | Non-admin inserts are forced to `draft`; instructors may only move `draft → in_review`; owner, `published_at`, `review_note`, `enrollment_count` are admin/trigger-only |
| `guard_enrollments`, `guard_lesson_progress`, `guard_submissions`, `guard_applications` | before insert/update | Learners can't set completion; completed lessons stay completed; quiz/assignment lessons can't be marked complete directly; learners edit submissions only until graded, instructors only set grade/feedback |
| `set_course_id_from_module`, `set_course_id_from_lesson` | before insert | Derive the denormalised `course_id`; never trusted from the client |
| `check_course_completion` | after insert/update of status on `lesson_progress`, definer | Completion rules (PRD D3); sets `enrollments.completed_at`, inserts certificate once, notifies. Quiz passes and assignment submissions flow through `lesson_progress`, so one trigger covers all kinds |
| `complete_on_submission` | after insert on `submissions`, definer | Submitting completes the assignment lesson |
| `count_enrollments` | after insert/delete on `enrollments`, definer | Maintains `courses.enrollment_count` |
| `after_course_status`, `after_application_decided`, `after_submission_graded`, `audit_profile_changes` | after triggers, definer | Notifications and audit rows. Approving an application sets the role to instructor. Kept separate from the guards because guards must run as the caller and `notify`/`write_audit` are not executable by users |
| `guard_code_drafts`, `complete_on_solved` | triggers on `code_drafts` | A draft needs an exercise on a `code` lesson (so it cannot bypass a quiz or assignment); the first solve completes the lesson |
| `stamp_question`, `stamp_reply`, `stamp_review`, `refresh_rating` | triggers, definer | Copy the author's name, pin identity, keep the course rating current |
| `after_question`, `after_reply`, `after_announcement` | after triggers, definer | Notify the instructor, the asker, or every enrolled learner |
| `in_course(uuid)` | `stable security definer` | Enrolled, owner or admin |
| `submit_quiz_attempt(lesson_id, answers jsonb)` | RPC, security definer | Check enrollment and attempts left, grade against `quiz_keys`, insert attempt, upsert progress, return score and per-question result — one transaction |
| `reorder_curriculum(course_id, payload jsonb)` | RPC, security invoker | Rewrite module/lesson positions atomically (deferred unique constraints) |
| `course_analytics(course_id)` | RPC, security invoker | Enrollment series, completion rate, learners active in 7 days, quiz average, per-lesson drop-off, score histogram |
| `course_roster(course_id, search, sort, limit, offset)` | RPC, owner or admin only | One page of learners with progress, last activity, quiz average and the total count. Computed in the database because the API returns at most 1,000 rows per request |
| `stamp_certificate` | before insert on `certificates` | Copies the learner's, course's and instructor's names, so a certificate never changes afterwards |
| `send_support_message(name, email, topic, body)` | RPC, security definer, granted to `anon` | Stores a contact message and notifies admins. 5 per address per day, 200 per hour in total. Open to suspended users |
| `close_support_message(id, closed)` | RPC, admin only | Marks a message answered or reopens it |
| `platform_report(from, to)` | RPC, admin only | Admin reports |
| `verify_certificate(code)` | RPC, security definer, granted to `anon` | Returns learner name, course title, instructor name, issue date only |
| `save_quiz(lesson_id, pass_score, max_attempts, questions jsonb)` | RPC, security invoker | Replaces a quiz's questions and answer keys in one transaction and validates them (migration `…0500`) |
| `admin_list_users(search, role, suspended, limit, offset)` | RPC, security definer, admin only | User directory with emails from `auth.users`, which RLS cannot expose |

## 5. Access control

Migrations, in order: `…0100` core schema, `…0200` RLS and guards, `…0300` triggers and RPCs, `…0400` storage, `…0500` Studio/admin RPCs, `…0600` ZIP MIME type, `…0700` policy fixes. Each is covered by `supabase/tests/*.test.sql` (851 pgTAP tests: allowed and denied case for every rule); `20261223000100`–`000400` add coding exercises and the student features; `20261226000100`–`000200` add certificate names, contact messages, the roster and analytics totals.

### 5.1 Session
`@supabase/ssr` keeps the session in cookies. `src/proxy.ts` (Next 16 renamed `middleware.ts` to `proxy.ts`) refreshes it on each request and redirects signed-out users away from `/onboarding`, `/dashboard`, `/learn`, `/certificates`, `/notifications`, `/settings`, `/studio`, `/admin`. Layouts for `/studio` and `/admin` check role and render a no-permission page otherwise.

### 5.2 RLS matrix
RLS is enabled on every table. ✓ = allowed, with the condition shown. Every cell gets a pgTAP test for both the allowed and the denied case.

| Table | Anyone (incl. anon) | Learner (self) | Instructor (own course) | Admin |
|---|---|---|---|---|
| profiles | select | update self (role guarded) | — | all |
| profile_private | — | select/update own (suspension guarded) | — | all |
| instructor_applications | — | insert / select own | — | select, update |
| categories | select | — | — | all |
| courses | select if published | — | select/insert/update own; insert forces `draft` | all |
| modules, lessons | select if course published | — | all on own | all |
| lesson_content, lesson_resources, quiz_questions | select if `is_preview` | select if enrolled | all on own | all |
| quiz_keys | — | — (RPC only) | all on own | all |
| enrollments | — | insert/select own, course published | select | all |
| lesson_progress, quiz_attempts | — | own; insert requires enrollment | select | select |
| notes | — | own | — | — |
| submissions | — | insert own; update own while `submitted` | select; update grade fields | all |
| certificates | via `verify_certificate` only | select own | select | select |
| notifications | — | select/update own | — | — |
| code_exercises | select if `is_preview` | select if enrolled | all on own | all |
| code_drafts | — | own, enrolled | select | select |
| saved_courses, bookmarks | — | own | — | — |
| questions, replies | — | select/insert if enrolled; resolve or delete own | select, reply, resolve, delete | all |
| announcements | — | select if enrolled | insert, delete | all |
| reviews | select with the course | insert/update own if enrolled, delete own | select | delete |
| enrollments (leave) | — | delete own until complete | — | all |
| support_messages | via `send_support_message` only | via `send_support_message` only | — | select; close via RPC |
| audit_log | — | — | — | select |

All write policies also require `is_active()` (not suspended), with one deliberate exception: a suspended user can still mark their own notifications read or delete them, which affects nobody else. Progress rows can only be created by enrolled learners (a free preview does not start progress). These rules were tightened in migration `…0700` after the pgTAP suite found gaps.

### 5.3 Storage

| Bucket | Public | Path | Read | Write |
|---|---|---|---|---|
| `avatars` | yes | `{uid}/…` | anyone | owner |
| `covers` | yes | `{course_id}/…` | anyone | course owner, admin |
| `course-media` | no | `{course_id}/{lesson_id}/…` | enrolled, preview lesson, owner, admin | owner, admin |
| `submissions` | no | `{course_id}/{uid}/…` | uploader, course owner, admin | uploader |

## 6. Server action contract

```ts
type ActionError = {
  code: 'VALIDATION' | 'UNAUTHENTICATED' | 'FORBIDDEN' | 'NOT_FOUND' | 'CONFLICT' | 'RATE_LIMITED' | 'INTERNAL';
  message: string;                        // shown to the user, says how to fix
  fieldErrors?: Record<string, string[]>; // from Zod
};
type ActionResult<T> = { ok: true; data: T } | { ok: false; error: ActionError };
```

Every action: parse input with its Zod schema → get the per-request Supabase client → run the query/RPC → map errors. Postgres codes map as `42501` (RLS or a guard) → `FORBIDDEN`, `23505` (unique) and `P0001` (custom conflict, e.g. no quiz attempts left) → `CONFLICT`, `23503`/`23514` → `VALIDATION`, `P0002` and `PGRST116` (no row) → `NOT_FOUND`, `28000` → `UNAUTHENTICATED`. Messages raised by our own SQL (`raise exception ... using errcode`) are written for users and passed through; other database messages are not. Anything else is logged server-side with a request id and returned as `INTERNAL` ("Something went wrong — try again (ref …)"). Logs never contain emails, tokens or submission content.

### 6.1 Actions

| Domain | Actions |
|---|---|
| catalog | `searchCourses({q, category, level, length, sort, page})`, `getCourse(slug)` |
| auth | `signUp`, `signIn`, `signInWithMagicLink`, `requestReset`, `updatePassword`, `signOut` |
| profile | `saveOnboarding`, `updateProfile`, `setTheme` |
| enrollment | `enroll(courseId)` |
| player / progress | `getLesson`, `getMediaUrl(lessonId \| resourceId)`, `saveProgress({lessonId, positionSec})`, `markComplete(lessonId)`, `addNote`, `deleteNote` |
| quiz | RPC `submit_quiz_attempt` |
| assignment | `submitAssignment({lessonId, bodyText?, filePath?})` |
| teach | `applyToTeach` |
| studio | `createCourse`, `updateCourse`, `deleteDraftCourse`, `upsertModule`, `deleteModule`, `upsertLesson`, `deleteLesson`, RPC `reorder_curriculum`, `saveQuiz`, `createUploadUrl`, `attachMedia`, `submitForReview`, `gradeSubmission`, `exportRoster`, RPC `course_analytics` |
| admin | `setRole`, `setSuspended`, `reviewCourse({courseId, decision, note})`, `decideApplication`, RPC `platform_report` |
| notifications | `markRead`, `markAllRead` |
| support | `sendMessage`, `setMessageClosed` |

### 6.2 Pagination
Catalog and admin tables: offset with `.range()` and `count: 'exact'` (24 / 50 per page), page number in the URL. Notifications: keyset on (`created_at`, `id`).

### 6.3 Upload pipeline
1. Client picks a file; client-side check of type and size for instant feedback.
2. `createUploadUrl({bucket, courseId, lessonId?, fileName, size, mime})` re-validates (allow-list: `video/mp4`, `video/webm` ≤ 500 MB; `application/pdf`, `application/zip`, `image/png|jpeg|webp` ≤ 25 MB; avatars ≤ 5 MB), checks ownership, builds the path, returns a signed upload URL.
3. Browser uploads directly to Storage with progress and cancel.
4. `attachMedia` stores the path on the lesson/resource/course. Storage policies make the upload fail if steps were skipped.
5. Playback/download: `getMediaUrl` returns a signed URL valid for 1 hour after the RLS check passes.

Files nothing refers to any more are deleted by the action that replaced them (`src/features/media/cleanup.ts`): a replaced video, cover or avatar, and the folder of a deleted lesson, module or draft course. A draft's files are deleted before its row, because Storage checks who owns the course. A failed clean-up is logged and never shown to the user.

### 6.3a Next 16 specifics
- `createClient()` calls `await connection()` before reading cookies, so every database read is request-time (supabase-js reads `Date.now()`, which Next rejects during prerendering).
- Index redirects that must be real HTTP 307s live in `next.config.ts` `redirects()` (a `redirect()` inside a streamed layout becomes a meta refresh).
- `NavLink` reads the pathname inside its own `<Suspense>` so shells stay prerenderable on dynamic routes.

### 6.4 Progress saving
The player calls `saveProgress` at most every 10 s while playing, on pause, and on `visibilitychange` to hidden (via `navigator.sendBeacon` fallback route if the action cannot run). Writes are idempotent upserts; position never moves a completed lesson back to in-progress.

### 6.5 Running learner code
`src/features/code/runner.ts` starts a worker from `public/runner/`: `js-worker.js`, or `python-worker.js` with a self-hosted Pyodide (copied from `node_modules` by `scripts/copy-pyodide.mjs` before `dev` and `build`; git-ignored). Both use `harness.js`, which converts lists and trees, compares results and captures printed output; `prelude.py` is its Python counterpart. The page terminates the worker on timeout, the only way to stop an endless loop. `next.config.ts` gives `/runner/*` its own CSP, so the relaxed script rules never apply to pages. `pnpm check:exercises` runs every seeded solution through the same harness in both languages.

### 6.6 Animations
`scripts/animations/scenes.ts` computes each scene by running the algorithm it shows; `record.mts` draws and records it in Chrome (`pnpm videos:dsa`). The voice reads each step's caption, which the scene computes, and then the explanation in `narration.ts`, one entry per step. The caption on screen is the sentence being spoken, and the same words form the transcript in the lesson text.

A DSA video opens with a cartoon (`cartoon/dsa-stories.ts`); then the computed scene is drawn on a classroom blackboard (`dsaFilm` in `cartoon/narration.ts`).

The System Design cartoons use the same recorder (`pnpm videos:system-design`). A story in `cartoon/stories.ts` is a list of shots, each with its text and its pictures; `cartoon/art.ts` draws the pictures as canvas code, so there are no image files or licences to track. The Indian English voice (`voice/indian/speak.py`) transcribes each sentence it has spoken and repeats it when the words or the pitch are off.

Speech comes from Svara TTS v1 (listed as Apache 2.0, built on a Llama 3.2 model) and runs locally on an Apple silicon Mac in its own Python environment, `scripts/animations/voice/indian/`, so the app never installs it. macOS system voices are not used: Apple licenses them for personal use only. Spoken sentences are cached by their text, so a changed sentence costs one new clip.

## 7. Environment

`.env.example`:
```
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
SEED_PASSWORD=
```
Env is validated with Zod at startup (`src/lib/env.ts`); a missing variable fails fast with its name. `SUPABASE_SERVICE_ROLE_KEY` and `SEED_PASSWORD` are read only by `scripts/seed.ts`; a build check fails if `src/` imports them.

## 8. Local development

Verified commands live in `AGENTS.md` §3. Supabase CLI 3.x writes `supabase/config.jsonc` (not `config.toml`). This project uses ports **34320–34329** — below 49152 on purpose: Windows (Hyper-V/WinNAT) reserves blocks of ports in the 49152+ dynamic range at boot, which once swallowed the earlier 5542x choice (API 34321, DB 34322, Studio 34323, Mailpit 34324) so it can run beside another local Supabase project on the default 5432x ports. Realtime, edge runtime and analytics are disabled because the app does not use them. Email confirmation is on, minimum password length 8, storage limit 500 MiB. The SQL seed is disabled; `pnpm seed` loads demo data through the Auth admin API and refuses to run against anything but a local URL.

Local auth emails are visible in Mailpit at http://127.0.0.1:34324.

Demo videos are four 20-second branded MP4s in `scripts/sample-media/`, generated locally by `node scripts/make-sample-videos.mjs` (records a canvas in the installed Chrome; no download). The seed uploads one per video lesson to the private `course-media` bucket, so demo playback uses the same signed-URL path as real uploads. (Public sample-video URLs were tried first and turned out to return 403.)

## 9. Testing strategy

| Layer | Tool | What |
|---|---|---|
| Database | pgTAP via `supabase test db` | Every RLS cell (allowed and denied), each RPC including failure paths (not enrolled, no attempts left, wrong owner), completion trigger, guard triggers |
| Unit | Vitest | Zod schemas, error mapper, completion %, badge derivation, cover generator determinism, duration formatting |
| End to end | Playwright against local Supabase with seed data | Learner journey, instructor + admin journey, no-access cases, phone viewport smoke |
| Accessibility | `@axe-core/playwright` | Every route, light and dark |
| Static | `tsc --noEmit`, ESLint | Every phase |

## 10. Security checklist
- Service-role key never reaches `src/` or the client bundle (build check + grep of `.next/`).
- All tables have RLS on; `supabase db lint` and the security advisor show no open tables.
- `security definer` functions pin `search_path` and check the caller.
- Markdown is sanitized; uploads are type- and size-checked server-side and by bucket limits.
- Signed URLs expire in 1 hour.
- No personal data in logs or URLs.

## 11. Deployment (outside v1 build scope)
Target: Vercel for the app, Supabase Cloud for data. Note the Supabase free tier's 50 MB per-file limit; a paid tier or external video host is needed for larger videos.
