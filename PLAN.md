# Krudex LMS — Master Plan (v1)

## Context

The user wants a production-ready public Learning Management System, planned end to end before any code is written. The designated source of truth, `Fable 5.2.md`, turned out to be a **working-rules file** (a CLAUDE.md template dated 2026-11-16): engineering habits, Windows shell notes, design rules. It holds **no product scope, roles, workflows, or branding**. Product scope therefore comes from the user's brief plus four decisions they made:

| Decision | Answer |
|---|---|
| Audience | Public course platform, single org, brand **Krudex**: open signup, public catalog, instructors publish, admins moderate |
| Payments | Free only in v1 (no price column, nothing to migrate later until needed) |
| Stack | **Next.js + Supabase** (Postgres, Auth, Storage, RLS) |
| Location | Code in `C:\dev\krudex-lms` (git repo, outside OneDrive). User also wants `PLAN.md`, `PRD.md`, `TRD.md`, `AGENTS.md` written as files |

Machine (checked): Node 26.1, pnpm 12.15, Docker 29.4, git 2.47. No psql (not needed; Supabase CLI runs Postgres in Docker).

---

## 1. What Fable 5.2.md contributes (constraints, not features)

- **Engineering:** read before writing; simplest thing; validate at boundaries only; never swallow errors; no dead code or TODOs; no secrets in code or fixtures; tests cover failure paths; boring, reversible tech; confirm hard-to-reverse choices (schema, framework) with the user; verify by running; report honestly.
- **Design:** tokens defined once; one spacing scale, small type scale, **single accent color**; **light + dark, WCAG AA in both**; every state designed (empty, loading, error, long text, many items, no permission); phone width with no horizontal scroll; keyboard-only use with visible focus and labels; real content, never lorem ipsum; **no purple gradients, emoji icons, everything centered, nested cards, shadows everywhere**; buttons say what happens; errors say how to fix.
- **Environment:** Windows 11, PowerShell 5.1 (`;` not `&&`), quote paths, long-running processes in background or `.claude/launch.json`.
- **Housekeeping:** once a project exists, sections 1–3 (stack, folder map, verified commands) must be filled from real files and commands. This becomes the repo's `AGENTS.md`.

## 2. Gaps, ambiguities and defaults taken

| # | Gap | Default I'll take (say so to redirect) |
|---|---|---|
| G1 | No product spec at all | Scope = user's brief (catalog, onboarding, player, quizzes, assignments, certificates, instructor studio, admin). Written up as `docs/PRD.md` |
| G2 | How someone becomes an instructor | Everyone signs up as learner; a learner can **apply to teach** (short form); admin approves → role becomes instructor |
| G3 | Course moderation | Instructor submits draft → `in_review` → admin publishes or returns with a note. Edits to a published course go live immediately (no re-review) in v1 |
| G4 | When is a course "complete" | Every lesson complete: video ≥ 90% watched or marked done, article marked done, quiz passed, assignment **submitted** (grading doesn't block the certificate) |
| G5 | Video hosting | Upload MP4 to private Supabase Storage, play via short-lived signed URL; or paste a YouTube/Vimeo link. No transcoding/HLS in v1 |
| G6 | Certificates | HTML/SVG certificate page with print-to-PDF stylesheet + public verification URL `/verify/[code]` |
| G7 | Notifications | In-app only (bell + list). Email only for Supabase auth mails (local Mailpit in dev) |
| G8 | Hosting/deploy | Not in v1 build scope. Target noted as Vercel + Supabase Cloud; cloud Storage free tier caps files at 50 MB (local dev set to 500 MB) |
| G9 | Badges | Derived from data (no table): course complete, first lesson, 7-day streak, perfect quiz |

**Not in v1 (skipped on purpose):** payments, ratings/reviews, discussion forums, live classes, cohorts/due dates, multi-tenant orgs, i18n, SCORM/xAPI, email notifications, WYSIWYG editor (Markdown + preview instead), video transcoding, social login (email+password and magic link only).

---

## 3. Requirements Traceability Matrix

`F-` = Fable 5.2.md constraint. `P-` = product requirement from the brief/answers. "Action" = Next.js server action or SQL RPC (section C.3).

| ID | Requirement | UI screen | Action / endpoint | Tables |
|---|---|---|---|---|
| P-01 | Public landing + catalog with search & filters | `/`, `/courses` | `searchCourses` (query) | courses, categories, course_cards view |
| P-02 | Course detail with syllabus & preview lessons | `/courses/[slug]` | `getCourse` | courses, modules, lessons |
| P-03 | Sign up / log in / reset password / sign out | `/signup`, `/login`, `/reset`, `/auth/callback` | Supabase Auth + `signUp`, `signIn`, `signOut` | auth.users, profiles |
| P-04 | Onboarding (interests, weekly goal) | `/onboarding` | `saveOnboarding` | profiles |
| P-05 | Personalised learner dashboard | `/dashboard` | `getDashboard` | enrollments, lesson_progress, courses |
| P-06 | Enroll in a free course | `/courses/[slug]` | `enroll` | enrollments |
| P-07 | Course player: video, article, resources | `/learn/[slug]/[lessonId]` | `getLesson`, `getMediaUrl` | lessons, lesson_content, lesson_resources, storage |
| P-08 | Notes on lessons (timestamped for video) | player → Notes panel | `addNote`, `deleteNote` | notes |
| P-09 | Progress persistence & resume | player, dashboard | `saveProgress` (debounced) | lesson_progress, enrollments.last_lesson_id |
| P-10 | Quizzes, auto-graded, attempts limit | player (quiz lesson) | RPC `submit_quiz_attempt` | quiz_questions, quiz_keys, quiz_attempts |
| P-11 | Assignments, file/text submission | player (assignment lesson) | `submitAssignment` | submissions, storage `submissions` |
| P-12 | Certificate on completion + public verify | `/certificates`, `/certificates/[id]`, `/verify/[code]` | trigger `issue_certificate_if_complete` | certificates |
| P-13 | Badges / achievements | `/dashboard` | derived in `getDashboard` | lesson_progress, quiz_attempts, certificates |
| P-14 | Apply to teach | `/teach` | `applyToTeach` | instructor_applications |
| P-15 | Instructor course builder (modules/lessons, reorder) | `/studio/courses/[id]/curriculum` | `createCourse`, `updateCourse`, `upsertModule`, `upsertLesson`, `reorder_curriculum`, `deleteLesson` | courses, modules, lessons, lesson_content |
| P-16 | Media uploads (video, thumbnail, resources) | studio lesson editor | `createUploadUrl` → direct upload | storage buckets |
| P-17 | Quiz builder | studio lesson editor | `saveQuiz` | quiz_questions, quiz_keys |
| P-18 | Submit course for review | studio course settings | `submitForReview` | courses |
| P-19 | Grading & feedback | `/studio/grading` | `gradeSubmission` | submissions, notifications |
| P-20 | Student roster & analytics | `/studio/courses/[id]/students`, `/analytics` | RPC `course_analytics` | enrollments, lesson_progress, quiz_attempts |
| P-21 | Admin user management (roles, suspend) | `/admin/users` | `setRole`, `setSuspended` | profiles, audit_log |
| P-22 | Admin course moderation | `/admin/courses` | `reviewCourse` (publish / return / archive) | courses, audit_log, notifications |
| P-23 | Admin instructor applications | `/admin/applications` | `decideApplication` | instructor_applications, profiles |
| P-24 | Admin reporting | `/admin/reports` | RPC `platform_report` | all (aggregates) |
| P-25 | In-app notifications | header bell, `/notifications` | `markRead` | notifications |
| P-26 | Profile & settings (name, avatar, theme) | `/settings` | `updateProfile` | profiles, storage `avatars` |
| F-01 | Learners only see content of enrolled courses | all player routes | RLS on lesson_content, storage `course-media` | — |
| F-02 | Instructors only modify own courses | studio | RLS on courses/modules/lessons | — |
| F-03 | Tokens, single accent, light/dark, AA | all | `src/styles/tokens.css` | — |
| F-04 | Every state designed | all | skeletons, `EmptyState`, `ErrorState`, `NoAccess` | — |
| F-05 | Phone width, keyboard-only, visible focus, labels | all | Phase 5 audit | — |
| F-06 | Real seed content, no lorem ipsum | all | `scripts/seed.ts` | — |
| F-07 | Validate at boundaries, errors say how to fix | all forms | Zod schemas + `ActionResult` | — |
| F-08 | Verified commands recorded in AGENTS.md §3 | — | Phase 0/6 | — |
| F-09 | No secrets in code/fixtures | — | `.env.local` git-ignored; `.env.example` | — |
| F-10 | Confirm hard-to-reverse choices | — | schema review checkpoint after Phase 1 | — |

---

## A. System architecture & tech stack

### A.1 Stack (exact versions recorded from the lockfile at scaffold time, not guessed now)

| Layer | Choice | Why |
|---|---|---|
| App | Next.js (App Router, latest stable), React, TypeScript strict | Server components read data, server actions mutate; one app |
| Data/Auth/Storage | Supabase: Postgres, Auth (email+password, magic link), Storage, RLS | User's choice; RLS is the authorization layer |
| Local Supabase | `supabase` CLI as devDependency, runs in Docker | `supabase start`, `db reset`, `gen types`, `test db` |
| DB access | `@supabase/supabase-js` + `@supabase/ssr` with generated `database.types.ts` | No ORM needed; types come from the schema |
| Migrations | Plain SQL in `supabase/migrations/` | Reviewable, RLS lives next to tables |
| Validation | Zod at every action boundary | One schema shared by form + action |
| Styling | Tailwind CSS v4 reading CSS-variable tokens | Tokens defined once |
| Primitives | Radix-based components copied in via shadcn/ui, restyled to tokens | Accessible behaviour without a component-library lock-in |
| Icons | Lucide (1.5 px stroke) + custom SVG set in same stroke | Consistent line style |
| Charts | Recharts | Instructor/admin analytics |
| Drag & drop | dnd-kit | Curriculum reorder, keyboard accessible |
| Markdown | react-markdown + rehype-sanitize | Article lessons, assignment briefs |
| Tests | Vitest (unit), pgTAP via `supabase test db` (RLS + RPCs), Playwright (E2E) | RLS is security-critical, so it gets its own tests |
| Lint/format | ESLint (Next config) + Prettier | |

### A.2 Authorization model
- Supabase Auth issues the session; `@supabase/ssr` stores it in cookies; `proxy.ts` (Next 16 name for middleware) refreshes it and redirects unauthenticated users away from `/dashboard`, `/learn`, `/studio`, `/admin`.
- Role lives in `profiles.role` (`learner | instructor | admin`). SQL helpers `auth_role()`, `is_admin()`, `owns_course(course_id)`, `is_enrolled(course_id)` (all `stable security definer`, `search_path` pinned).
- **RLS is the source of truth**; route guards in layouts are UX only. Service-role key is used **only** by `scripts/seed.ts`, never by the app.
- A trigger blocks changes to `profiles.role` / `suspended` unless `is_admin()`. Suspended users fail `is_active()` checks in all write policies.

### A.3 Repository layout (`C:\dev\krudex-lms`)
```
AGENTS.md            # Fable 5.2.md rules, sections 1–3 filled with real project facts
CLAUDE.md            # one line: @AGENTS.md
PLAN.md              # this plan
docs/PRD.md          # product requirements (from section 2/3)
docs/TRD.md          # technical design (sections A, C)
.env.example
supabase/
  config.toml        # storage file limit 500MB, auth redirect URLs, Mailpit
  migrations/        # 0001_core.sql, 0002_rls.sql, 0003_rpc.sql, 0004_storage.sql ...
  tests/             # pgTAP: rls_*.test.sql, rpc_*.test.sql
scripts/seed.ts      # creates auth users via admin API, then inserts demo data
src/
  proxy.ts
  app/
    (marketing)/  page.tsx, courses/, courses/[slug]/, teach/, verify/[code]/
    (auth)/       login/, signup/, reset/, auth/callback/route.ts
    (app)/        onboarding/, dashboard/, learn/[slug]/[lessonId]/, certificates/, notifications/, settings/
    studio/       courses/, courses/[id]/{curriculum,lessons/[lessonId],students,analytics,settings}, grading/
    admin/        users/, courses/, applications/, reports/
  features/<domain>/   actions.ts · queries.ts · schemas.ts · components/
                       # domains: catalog, enrollment, player, progress, quiz, assignment,
                       # certificate, studio, admin, notifications, profile
  components/ui/       # primitives (Button, Input, Dialog, Tabs, Toast, Skeleton, EmptyState…)
  components/art/      # SVG illustrations, badges, cover generator
  lib/supabase/        # server.ts, browser.ts, middleware.ts
  lib/action.ts        # ActionResult type + error mapping
  lib/database.types.ts  # generated
  styles/tokens.css
e2e/                   # Playwright specs
```

### A.4 `.env.example`
```
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=        # from `supabase status` (anon/publishable key)
SUPABASE_SERVICE_ROLE_KEY=            # seed script only; never imported by src/
SEED_PASSWORD=                        # demo account password, seed script only
```

### A.5 Local workflow (PowerShell)
`pnpm install` → `pnpm supabase start` (Docker) → copy keys into `.env.local` → `pnpm db:reset` (migrations) → `pnpm seed` → `pnpm dev` (via `.claude/launch.json`, background). Scripts: `typecheck`, `lint`, `test`, `test:db`, `test:e2e`, `db:types`. Each is run once and recorded in AGENTS.md §3 only after it works.

---

## B. UI, UX & graphic design system

### B.1 Identity
> **Superseded 2026-11-28 by the Krudex brand** (logo reveal video + krudex.in): black/`#0a0a0a`/`#121212` surfaces, `#262626` borders, `#ededed` text, Krudex blue accent (`#236899` light theme, `#4a9ede` dark theme — `#2b7bb4` itself fails AA as text on dark cards), Outfit headings + Plus Jakarta Sans text, the split-X wordmark (`src/components/shell/wordmark.tsx`) and the BUILD • SOLVE • SCALE tagline. Values live in `src/styles/tokens.css`. The palette and fonts below are the original v1 proposal.

**Krudex** — "a well-kept study": warm paper surfaces, ink text, one deep-teal accent, an editorial serif for headings. Calm, focused, not a SaaS dashboard.

### B.2 Color tokens (one accent; every pair checked to AA in Phase 1 with a contrast script)
| Token | Light | Dark |
|---|---|---|
| `--bg` | `#FBFAF7` | `#0F1114` |
| `--surface` | `#FFFFFF` | `#171A1F` |
| `--surface-2` | `#F3F1EC` | `#1F232A` |
| `--border` | `#E4E0D8` | `#2C313A` |
| `--text` | `#16181D` | `#ECEDEF` |
| `--text-muted` | `#5B5F68` | `#A2A7B0` |
| `--accent` | `#0B6E63` | `#4CC3B1` |
| `--accent-fg` (text on accent) | `#FFFFFF` | `#06201C` |
| `--accent-soft` | `#E3F2EF` | `#15302C` |
| `--success` | `#1F7A3D` | `#5BC783` |
| `--warning` | `#8A5A00` | `#E8B04B` |
| `--danger` | `#B42318` | `#F07167` |
| `--focus` | accent, 2 px ring + 2 px offset | same |

Theme: follows `prefers-color-scheme`, overridable in Settings (stored in cookie to avoid flash).

### B.3 Type, space, shape, depth, motion
- **Fonts** (via `next/font`): *Fraunces* (display: h1–h2, certificate, hero), *Geist* (UI/body), *Geist Mono* (code, timestamps).
- **Type scale** (px): 12 · 14 · 16 (body) · 18 · 20 · 24 · 30 · 38 · 48. Body line-height 1.6, headings 1.15. Article lessons max 68ch.
- **Spacing** (4 px base): 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64 · 96.
- **Radii:** 6 controls · 10 cards · 16 sheets/dialogs · full pills/avatars.
- **Depth:** cards use a 1 px border, not a shadow. Two shadows only: `--shadow-raised` (menus, popovers) and `--shadow-overlay` (dialogs, sheets).
- **Motion:** 120 ms (hover/press), 200 ms (panels), 320 ms (page-level, progress fills); easing `cubic-bezier(.2,.8,.2,1)`; all disabled under `prefers-reduced-motion`.

### B.4 Custom graphic assets (all inline SVG React components using `currentColor` + token vars, so they theme automatically)
- **Illustration style:** 1.5 px ink line drawings over flat `--surface-2`/`--accent-soft` shapes, slight paper-grain texture; no gradients, no people-with-tiny-heads clip art.
- **Hero:** stacked modules forming a staircase toward an open book; lines animate in once.
- **Empty states (6):** no enrollments, no search results, empty studio, nothing to grade, no notifications, no certificates. Each has a one-line message and the one action that fixes it.
- **Onboarding (3):** pick interests, set weekly goal, first course suggestion.
- **Error pages:** 404 (torn page), 500 (unplugged lamp), no-permission (locked drawer).
- **Course cover generator:** when no thumbnail is uploaded, a deterministic SVG cover from `course.id` seed: 5 pattern families (grid, waves, rings, stripes, dots) × category glyph × title set in Fraunces (since 2026-12-24 cards show one picture per category without lettering; the share image keeps the title). Same art at 16:9 card and 1200×630 share size. Instructors can upload their own instead.
- **Badges (4 derived):** medallion shapes with a line glyph each — first lesson, 7-day streak, perfect quiz, course complete.
- **Certificate:** landscape A4/Letter, SVG guilloché border generated from the course seed, Fraunces name, verification code + QR (via `qrcode` package, SVG output).
- **Icons:** Lucide everywhere; any custom icon drawn on the same 24 px grid / 1.5 px stroke.
- **Data cards:** one primary number (30 px), label above (12 px muted, uppercase tracking), sparkline or delta below. Never more than four in a row.

### B.5 Screens and journeys

**Visitor → Learner**
1. Landing: hero + value line + search box + 3 featured categories + "Start learning" (signup).
2. Catalog `/courses`: search (Postgres full-text), filters (category, level, length bucket), sort (newest, most enrolled), URL-synced, 24 per page; skeleton cards while loading; empty state with "Clear filters".
3. Course page: cover, outcomes, syllabus accordion with durations, preview lessons playable without login, instructor card, sticky "Enroll — free" (→ login if needed, then enroll and drop into lesson 1).
4. Signup → email confirm (Mailpit locally) → Onboarding (interests, weekly goal minutes) → Dashboard.
5. Dashboard: "Continue" hero card (last lesson, progress ring), weekly goal meter, enrolled courses with progress, recommended by interests, badges, recent certificates.
6. **Player** `/learn/[slug]/[lessonId]`: collapsible curriculum rail (left) with completion ticks; content (centre); Notes / Resources tabs (right drawer, bottom sheet on mobile); top bar with course progress and Prev/Next; focus mode hides both rails; shortcuts `J/K` prev/next, `N` notes, `F` focus, `Space` play/pause. Video resumes at saved position, saves every 10 s and on pause/tab-hide; auto-complete at 90%. Articles: "Mark complete". Optimistic tick on completion with rollback toast on failure.
7. Quiz: one question per step, progress dots, submit → score + per-question feedback; retry if attempts remain; pass mark set per quiz.
8. Assignment: brief (Markdown), text and/or file upload, status chip (Submitted / Graded), grade + feedback when returned.
9. Course complete → celebratory screen (restrained: badge draw-in, no confetti storm) → certificate page with Print/Save PDF and share link.

**Instructor**
1. `/teach` apply form → pending banner → approval notification → Studio unlocked.
2. Studio home: my courses (draft / in review / published) + "New course".
3. Course builder: Settings (title, slug, summary, outcomes, category, level, cover) · Curriculum (modules and lessons, drag-and-drop + keyboard reorder, inline rename) · Lesson editor per kind (video upload with progress bar or URL, Markdown with live preview, quiz question builder, assignment brief) · Preview as learner · Submit for review (checklist: ≥1 module, every lesson has content, cover set).
4. Students: roster with progress %, last active, quiz averages; search; CSV export.
5. Grading queue: oldest first, submission viewer, grade (0–100) + feedback, "Return to learner".
6. Analytics: enrollments over time, completion rate, lesson drop-off funnel, quiz score distribution.

**Admin**
1. Users: search, filter by role/status, change role, suspend/restore (audited).
2. Course moderation queue: preview course, Publish / Return with note / Archive.
3. Instructor applications: approve/decline with note.
4. Reports: signups per week, enrollments, completions, top courses, active learners (7/30 days).

### B.6 States, responsiveness, motion
- Every data region has: skeleton (matching final layout), empty (illustration + one action), error (what failed + Retry), no-permission. Long titles clamp to 2 lines with full text in `title`/tooltip; lists paginate.
- Breakpoints: <640 phone (rails become sheets, tables become cards), 640–1024 tablet (curriculum rail collapsible overlay), >1024 desktop (three-pane player).
- Optimistic UI: enroll, mark complete, add note, reorder lessons, mark notification read — each with rollback + error toast.
- Toasts via `aria-live="polite"`; dialogs trap focus and restore it.

---

## C. Backend, data model & security

### C.1 Schema (Postgres, `public` schema; all ids `uuid default gen_random_uuid()`, all tables `created_at timestamptz default now()`)

**Enums:** `user_role(learner,instructor,admin)`, `course_status(draft,in_review,published,archived)`, `course_level(beginner,intermediate,advanced)`, `lesson_kind(video,article,quiz,assignment)`, `progress_status(in_progress,completed)`, `submission_status(submitted,graded)`, `application_status(pending,approved,declined)`.

| Table | Columns (key ones) | Keys / constraints / indexes |
|---|---|---|
| profiles | id (=auth.users.id), full_name, avatar_path, bio, role, suspended bool, interests uuid[], weekly_goal_min int, onboarded_at | PK id FK auth.users on delete cascade; created by trigger on auth signup |
| instructor_applications | id, user_id, headline, expertise, sample_url, status, decided_by, decided_at, note | partial unique (user_id) where status='pending' |
| categories | id, slug, name, glyph | unique slug |
| courses | id, instructor_id, category_id, slug, title, subtitle, summary, outcomes text[], level, cover_path, cover_seed int, status, review_note, published_at, search tsvector (generated) | unique slug; idx (status, published_at desc); GIN(search); idx instructor_id |
| modules | id, course_id, title, position | unique (course_id, position) deferrable |
| lessons | id, module_id, course_id (denormalised for RLS), title, kind, position, duration_sec, is_preview, pass_score, max_attempts | unique (module_id, position) deferrable; idx course_id |
| lesson_content | lesson_id PK/FK, body_md, video_path, video_url | separated so syllabus stays public while content is gated |
| lesson_resources | id, lesson_id, name, file_path, size_bytes | idx lesson_id |
| quiz_questions | id, lesson_id, position, prompt, kind (single/multi/true_false), options jsonb `[{id,text}]`, explanation | idx lesson_id |
| quiz_keys | question_id PK/FK, correct_ids text[] | **no learner access**; read only inside RPC |
| enrollments | id, user_id, course_id, last_lesson_id, completed_at | unique (user_id, course_id); idx course_id |
| lesson_progress | user_id, lesson_id, course_id, status, position_sec, completed_at, updated_at | PK (user_id, lesson_id); idx (course_id, user_id) |
| notes | id, user_id, lesson_id, body (≤2000), position_sec | idx (user_id, lesson_id) |
| quiz_attempts | id, user_id, lesson_id, answers jsonb, score int, passed bool | idx (user_id, lesson_id) |
| submissions | id, user_id, lesson_id, course_id, body_text, file_path, status, grade int check 0–100, feedback, graded_by, graded_at | unique (user_id, lesson_id) (resubmit = update until graded) |
| certificates | id, user_id, course_id, code (short unique, url-safe), issued_at | unique (user_id, course_id); unique code |
| notifications | id, user_id, kind, title, body, link, read_at | idx (user_id, read_at, created_at desc) |
| audit_log | id, actor_id, action, target_table, target_id, meta jsonb | admin-read only; written by triggers/RPCs |

**Schema as built is in docs/TRD.md §4 and supersedes the table above** (profiles split into public `profiles` + `profile_private`; `courses.enrollment_count` added).

**Views (security_invoker):** `course_cards` (course + instructor name + lesson count + total duration + enrollment count) for catalog/dashboard.

**Triggers / functions:** `handle_new_user` (profile row), `guard_profile_admin_fields`, `touch_updated_at`, `issue_certificate_if_complete` (after progress/attempt/submission change), `notify_*` (graded, course reviewed, application decided), `audit_*` on admin changes. RPCs: `submit_quiz_attempt(lesson_id, answers)` (security definer: checks enrollment + attempts, grades against `quiz_keys`, writes attempt + progress atomically), `reorder_curriculum(course_id, payload)`, `course_analytics(course_id)`, `platform_report(range)`.

### C.2 RLS rules (every table has RLS on; pgTAP test per rule incl. the denied case)
- **courses:** anyone `select` where published; instructor `select/insert/update` own (insert forces `instructor_id = auth.uid()` and `status='draft'`; status may only move draft→in_review); admin all.
- **modules/lessons:** select when parent course is published or owned or admin; write when owner or admin.
- **lesson_content / lesson_resources:** select when `is_preview` OR `is_enrolled(course)` OR owner OR admin.
- **quiz_questions:** same as lesson_content. **quiz_keys:** owner/admin only.
- **enrollments:** user inserts own row for a published course; selects own; course owner selects for their course; admin all.
- **lesson_progress, notes, quiz_attempts:** user owns rows (and must be enrolled to insert); course owner can read progress/attempts (not notes).
- **submissions:** learner insert/update own while `status='submitted'`; course owner select + update grade fields; admin all.
- **certificates:** owner select; public verification through RPC `verify_certificate(code)` returning name/course/date only.
- **notifications:** own only. **profiles:** public `select` of id, full_name, avatar_path, bio, role (email stays in auth.users); self update except guarded fields.
- **Storage buckets:** `avatars` (public read, owner write under `{uid}/`), `covers` (public read, course-owner write), `course-media` (private; path `{course_id}/…`; read if enrolled/preview/owner/admin, write if owner), `submissions` (private; path `{course_id}/{uid}/…`; read by uploader + course owner).

### C.3 Action contract
- Reads: server components call `features/*/queries.ts` with the per-request server client (RLS applies as the user).
- Writes: server actions in `features/*/actions.ts`. Each: `schema.safeParse(input)` → Supabase call → `ActionResult<T> = { ok: true, data } | { ok: false, error: { code: 'VALIDATION'|'UNAUTHENTICATED'|'FORBIDDEN'|'NOT_FOUND'|'CONFLICT'|'RATE_LIMITED'|'INTERNAL', message, fieldErrors? } }`. Postgres error codes (e.g. `42501` RLS, `23505` unique) map to these codes with user-facing messages; unexpected errors are logged with a request id and shown as "Something went wrong — try again (ref …)".
- Route handlers only where HTTP is needed: `/auth/callback` (code exchange), `/courses/[slug]/opengraph-image` (cover art).
- Pagination: offset via `.range()` with `count: 'exact'` for catalog/admin tables (24/50 per page); keyset (`created_at, id`) for notifications.
- Uploads: action `createUploadUrl({ bucket, courseId, kind, fileName, size, mime })` validates owner, MIME allow-list (mp4/webm, pdf/zip/images, ≤500 MB video, ≤25 MB others) and returns a signed upload URL; browser uploads directly with progress; then `attachMedia` saves the path. Playback via `getMediaUrl` → signed URL (1 h).
- Abuse limits: Supabase Auth rate limits for auth; per-user insert caps on notes/submissions enforced by check in RPC/action.

**Action list:** catalog `searchCourses, getCourse` · auth `signUp, signIn, signInWithMagicLink, requestReset, updatePassword, signOut` · profile `saveOnboarding, updateProfile, setTheme` · learning `enroll, getLesson, getMediaUrl, saveProgress, markComplete, addNote, deleteNote, submit_quiz_attempt, submitAssignment` · teach `applyToTeach` · studio `createCourse, updateCourse, deleteDraftCourse, upsertModule, deleteModule, upsertLesson, deleteLesson, reorder_curriculum, saveQuiz, createUploadUrl, attachMedia, submitForReview, gradeSubmission, exportRoster, course_analytics` · admin `setRole, setSuspended, reviewCourse, decideApplication, platform_report` · notifications `markRead, markAllRead`.

### C.4 Seed data (`scripts/seed.ts`, idempotent; one shared password from `SEED_PASSWORD` in `.env.local`)
- Accounts: 1 admin, 3 instructors, 12 learners (one fresh with no enrollments to show empty states, one pending instructor applicant, one suspended).
- 6 categories (Data, Design, Web Development, Product, Writing, Business).
- 8 courses with real, plausible copy: e.g. "SQL for Product Analysts", "Accessible Interface Design", "TypeScript from the Ground Up", "Writing Clear Technical Docs". States: 5 published, 1 in review, 1 draft, 1 archived. Each published course: 3–5 modules, 3–6 lessons mixing video (short CC-licensed sample MP4s uploaded to Storage, plus YouTube links), articles, 1–2 quizzes (5–8 questions), 1 assignment.
- Progress spread: some learners 0%, mid-course, completed (with certificates); quiz attempts pass/fail; ungraded and graded submissions; notes; notifications.

---

## D. Phased roadmap (each phase ends runnable; checks run and reported before the next)

**Phase 0 — Repo & documents.** Create `C:\dev\krudex-lms`, `git init` on a `main` branch with first commit only when you ask. Write `PLAN.md` (this plan), `docs/PRD.md` (audience, roles, journeys, scope/non-goals, RTM P-rows, acceptance criteria per feature), `docs/TRD.md` (sections A + C in depth: stack, ERD diagram in Mermaid, RLS matrix, action contract, upload pipeline, testing strategy), `AGENTS.md` (Fable 5.2.md rules with §1–3 filled as facts become real) and `CLAUDE.md` → `@AGENTS.md`. Leave `Fable 5.2.md` in OneDrive untouched.
*Check:* files exist and read correctly.

**Phase 1 — Foundation & design system.** Scaffold Next.js + TS strict + Tailwind + ESLint/Prettier; Supabase CLI init/start; `tokens.css`, fonts, theme switch; UI primitives; SVG art set (hero, empty states, errors, badges, cover generator); app shells (marketing, app, studio, admin) with nav; migrations for full schema + RLS + storage buckets; generated types; seed script; `/dev/kitchen-sink` page showing every primitive and illustration in both themes.
*Check:* `typecheck`, `lint`, `build`, `db reset` + `seed` succeed; contrast script passes AA for all token pairs; kitchen sink screenshotted at 375 px and 1440 px, light and dark. **Schema review checkpoint with you before Phase 2** (Fable rule: hard-to-reverse).

**Phase 2 — Auth & core backend.** Auth pages, callback, middleware, role guards, profile trigger, onboarding save; `ActionResult` + error mapping; all RLS policies and RPCs; upload pipeline; pgTAP suite for every policy (allowed and denied).
*Check:* `test:db` green; manual: sign up via Mailpit link, log in as each seed role, confirm a learner gets 0 rows from another course's `lesson_content`.

**Phase 3 — Learner experience (wired).** Landing, catalog (search/filter/sort/paginate), course page, enroll, dashboard, player (video/article/resources/notes/progress/resume/shortcuts/focus), quizzes, assignments, completion + certificate + verify page, badges, notifications.
*Check:* Playwright: visitor → signup → onboarding → enroll → watch → quiz pass → assignment → certificate verify. Manual pass at phone/desktop widths.

**Phase 4 — Instructor & admin (wired).** Apply-to-teach; studio course CRUD, curriculum builder with reorder, lesson editors, quiz builder, media upload, preview-as-learner, submit for review; grading queue; roster + CSV; analytics. Admin users, moderation, applications, reports, audit log.
*Check:* Playwright: apply → admin approves → instructor builds course with video + quiz → submits → admin publishes → learner enrolls → submits assignment → instructor grades → learner sees grade + notification.

**Phase 5 — Visual polish & UX craft.** Motion pass, skeleton parity, every empty/error/no-permission state, long-text and many-items checks with seed edge cases, mobile sheets, keyboard-only walkthrough of all three roles, axe scan on every route, focus order.
*Check:* axe zero serious/critical; screenshots of each key screen at 375/768/1440 × light/dark.

**Phase 6 — Verification & hardening.** Re-walk the RTM row by row; Vitest for schemas, mappers, cover generator, completion logic; pgTAP + Playwright full run; `supabase db lint` / advisors for RLS and index gaps; Lighthouse on landing, catalog, player; security review (service key not bundled, signed URL expiry, upload MIME checks, no PII in logs); fill AGENTS.md §1–3 with verified commands.
*Check:* everything green, report lists each RTM item as verified / not verified.

## E. Build rules (applied every phase)
Re-read `AGENTS.md` and the PRD section for the phase first; no mocked backend calls after Phase 2; after each phase run typecheck, lint, build, tests and a browser look at narrow/wide, light/dark, then report a checklist of RTM items done, what was verified and how, and what wasn't.

### E.1 Model routing per phase
Rules and review steps live in `AGENTS.md` §4 ("Delegating to subagents"). Opus = main session; it reviews every delegated result before the phase is signed off.

| Phase | Opus (does itself) | Sonnet subagents | Haiku subagents |
|---|---|---|---|
| 1 Foundation | Scaffold choices, `tokens.css`, full schema + RLS + storage migrations, seed script structure, schema checkpoint with user | UI primitives, SVG art set and cover generator, app shells and nav, kitchen-sink page, seed course copy | Run installs/CLI init and report output, contrast-check script run, generate DB types |
| 2 Auth & backend | Middleware, session, role guards, `ActionResult` + error mapping, RPCs, upload pipeline | Auth pages UI, pgTAP tests from the RLS matrix, Zod schemas | Run `test:db` and report failures |
| 3 Learner | Player progress/resume logic, quiz submit flow, completion → certificate wiring | Landing, catalog, course page, dashboard, notes and resources panels, quiz/assignment UI, certificate + verify pages, Playwright learner journey | Run E2E and report output, take screenshots at set widths |
| 4 Instructor & admin | Curriculum reorder, media upload wiring, grading and moderation actions, analytics RPC | Studio pages, lesson editors, quiz builder UI, roster + CSV, admin tables, charts, Playwright journeys | Run E2E, collect results |
| 5 Polish | Final call on every state and a11y finding | Empty/error/loading states, motion pass, mobile sheets fixes | axe scan per route, screenshot matrix 375/768/1440 × light/dark |
| 6 Hardening | RTM audit, security review, sign-off | Unit tests for given functions | Full test/lint/build runs, bundle grep for service key, Lighthouse runs |

## Verification summary
- Commands: `pnpm typecheck`, `pnpm lint`, `pnpm build`, `pnpm test`, `pnpm test:db`, `pnpm test:e2e` (recorded in AGENTS.md only after they run).
- Browser: dev server via `.claude/launch.json`, checked with the built-in browser at 375 and 1440 px in both themes.
- Security: pgTAP denied-path tests for every RLS rule; grep bundle for service-role key.

## F. Build status (2026-11-28)

All six phases are built. Evidence comes from runs, not from reading code: **E2E** = Playwright journeys in `e2e/journeys` + `e2e/smoke.spec.ts`; **Audit** = `e2e/audit.spec.ts` (every route × 375/768/1440 × light/dark: no overflow, no console errors, one h1, axe serious/critical at 1440); **DB** = pgTAP `supabase/tests` (553 tests); **Unit** = Vitest (257 tests); **Manual** = clicked through in the browser during review.

| ID | Status | Verified by |
|---|---|---|
| P-01 Landing + catalog, search, filters, sort, paging | Done | E2E smoke (phone + desktop), Audit, Manual |
| P-02 Course page, syllabus, previews | Done | E2E lifecycle (preview dialog), Manual |
| P-03 Sign up / log in / magic link / reset / sign out | Done | E2E signup (Mailpit link, wrong password, `next` redirect, logout). Magic link + reset: built, not exercised end to end |
| P-04 Onboarding | Done | E2E signup, Manual |
| P-05 Dashboard | Done | Audit (amara, empty daniel, suspended zainab), Manual |
| P-06 Enroll | Done | E2E lifecycle, Manual |
| P-07 Player (rail, panes, focus, shortcuts, phone sheets) | Done | Audit, E2E, Manual. Keyboard shortcuts not automated |
| P-08 Notes | Done | Built + DB (privacy). UI add/delete not automated |
| P-09 Progress + resume + 90% auto-complete | Done | E2E lifecycle, Manual |
| P-10 Quizzes (server grading, attempts, no key leak) | Done | E2E lifecycle, DB, Manual |
| P-11 Assignments (text + file, edit until graded) | Done | E2E grading, Manual. File upload in submission not automated |
| P-12 Certificates + public verify | Done | E2E lifecycle (certificate → /verify as visitor), DB |
| P-13 Badges | Done | Unit (badge logic), Audit |
| P-14 Apply to teach | Done | E2E lifecycle (pending application approved) |
| P-15 Course builder + reorder | Done | E2E lifecycle, Manual (move up/down persisted) |
| P-16 Media uploads (video, cover, resources) with progress | Done | E2E lifecycle (MP4 + PNG cover). Resources upload not automated |
| P-17 Quiz builder | Done | E2E lifecycle, Manual, DB (`save_quiz` atomic) |
| P-18 Submit for review + checklist | Done | E2E lifecycle |
| P-19 Grading + feedback + notification | Done | E2E grading, Manual |
| P-20 Roster, CSV, analytics | Done | Audit. CSV download not automated |
| P-21 Admin users, roles, suspend | Done | E2E access (suspend/restore), DB |
| P-22 Course moderation | Done | E2E lifecycle (publish) |
| P-23 Instructor applications | Done | E2E lifecycle (approve) |
| P-24 Reports | Done | Audit |
| P-25 Notifications | Done | E2E lifecycle + grading |
| P-26 Profile & settings | Done | Audit. Avatar upload not automated |
| F-01/F-02 Access enforced in the database | Done | DB (allowed + denied for every rule), E2E access |
| F-03 Tokens, single accent, light/dark, AA | Done | `pnpm check:contrast`, Audit (axe both themes) |
| F-04 Every state designed | Done | Audit (empty, suspended, 404); error boundaries per route |
| F-05 Phone width, keyboard, focus, labels | Done | Audit (overflow at 375, axe), E2E smoke on Pixel 7 |
| F-06 Real seed content | Done | Unit (seed integrity), 51 quiz keys checked by hand |
| F-07 Validation + helpful errors | Done | Unit (schemas, error mapping) |
| F-08 Verified commands in AGENTS.md | Done | All run on 2026-11-28 |
| F-09 No secrets in code | Done | `.env.local` ignored; service key absent from client bundle (grep) |
| F-10 Hard-to-reverse choices confirmed | Done | Schema checkpoint with the user before Phase 2 |

Performance (production build, local machine, installed Chrome, median of 3 cold loads): `/` FCP/LCP 112 ms, `/courses` 104 ms, course page FCP 92 ms / LCP 392 ms. Lighthouse itself was not run (not installed).

**Known issues and limits (v1)**
- Resolved 2026-12-03: the flaky "Free preview" step in the course-lifecycle journey was a test locator, not the app. The lesson editor just left stays in the DOM hidden (Activity) and its "Free preview: anyone can watch…" switch matched first; the test now matches the curriculum switch by exact name (passes 4/4 on a production build, 2/2 in dev).
- Not-found on dynamic routes renders the not-found page with HTTP 200 (Next streams before `notFound()`); pages carry `noindex`.
- Resolved 2026-12-26: old files left in Storage, roster and analytics numbers cut off by the API's 1,000-row limit, and certificates that changed with the profile name (§H).
- The notifications page shows the newest 50.
- Weekly goal weeks are Monday–Sunday in UTC.
- Not built (by design, PRD §3): payments, general forums, email notifications, deployment config.

## G. Student experience and DSA course (2026-12-23)

Built on `feat/student-experience`. Requirements: `docs/PRD.md` P-27 to P-32; design: `docs/TRD.md` §6.5 and §6.6.

| ID | Verified by |
|---|---|
| P-27 Coding exercises (JavaScript, Python) | E2E student (failure, syntax error, endless loop, solve, reload, Python, hints, solution), `pnpm check:exercises` (47 of 47 in both languages), DB, Audit |
| P-28 Questions | E2E student, DB, Audit |
| P-29 Announcements | E2E student, DB, Audit |
| P-30 My learning, grades, notes, saved, leave | E2E student, DB, Audit |
| P-31 Calendar and dates | E2E student, Unit (`schedule.test.ts`), DB, Audit |
| P-32 Reviews | E2E student, DB, Audit |

DSA from Scratch to Advanced: 15 modules, 93 lessons, 47 exercises, 15 animations.

System Design: FAANG: 14 modules, 63 lessons (14 cartoons, 14 articles, 15 exercises, 14 quizzes, 6 graded design drills). Narrated in Indian English; Hindi and Telugu versions of the videos are open, because a lesson can hold only one video.

**Limits**
- A solved exercise is self-reported by the browser (PRD D7), so a certificate from a coding course is as strong as "Mark complete".
- E2E edits an existing exercise in Studio; creating one from an empty lesson is not automated.
- The narration is a computer voice (Svara TTS v1, Indian English). Captions show each sentence as it is spoken, and the lesson text holds the full script.
- Videos of the other courses are still silent 20-second placeholders.

## H. Running Krudex as a business (2026-12-26)

The user's decisions: lessons stay free and a paid Pro plan earns the money (PRD D11), sold in India and worldwide from its first day (D12), starting with the launch basics below.

### H.1 Launch basics: built

| ID | Verified by |
|---|---|
| P-33 Contact page and admin inbox | E2E launch, Unit, DB, Audit |
| P-34 Privacy policy and terms, as drafts | Audit. The wording needs a lawyer |
| P-35 Sitemap, robots, course facts, link previews | E2E launch, Unit. Not tested with Google's own tools, which need a public address |
| P-12 Certificates keep the names they were issued with | E2E launch, DB |
| P-15, P-16 Replaced and deleted files leave Storage | E2E launch (cover, lesson, draft course). Avatar and module: same code, not automated |
| P-20 Roster, CSV and analytics past 1,000 rows | E2E launch, DB |

Two faults were also fixed: browser autofill crashed every page with the search box, and `pnpm seed` deleted the demo data before noticing a missing video.

### H.2 Before the first real visitor

1. Fill in `src/lib/business.ts` and have a lawyer read `/privacy` and `/terms`.
2. Hosting, a domain and a database in the cloud (`docs/TRD.md` §11), with `NEXT_PUBLIC_SITE_URL` set to the domain: the sitemap and link previews use it.
3. An email provider for sign-up and password emails.
4. Real videos. Ten System Design cartoons were never recorded (queues, reliability, links, feed, chat, rides, booking, media, search, monitoring), so those lessons are shown as reading until the files exist. The other courses play silent 20-second placeholders.

### H.3 What others get wrong, and our answer

From public reviews and vendor comparisons, so treat it as a direction and not as measured data.

| Complaint elsewhere | Krudex |
|---|---|
| Support can't be reached | Contact page without an account, a person answers (built) |
| Renewals nobody expected, refunds refused | Pro: reminder before renewal, cancel in one click, refund rules in plain words (planned) |
| Courses removed or changed after buying | Lessons are free; an archived course stays open to its learners (built) |
| Certificates that prove little | Pro certificate shows the graded work behind it (planned) |

### H.4 Pro: next, not started

1. Needs from the user: a payment account for India and one for other countries, both prices, the refund rule, and who grades.
2. Database: plans, subscriptions and payments, written only by verified messages from the payment provider and never by the browser.
3. Checkout, receipts with tax, cancelling, renewal reminders.
4. What Pro unlocks: graded assignments with a promised turnaround, the graded certificate, interview preparation.
