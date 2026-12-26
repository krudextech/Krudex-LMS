# Krudex LMS — Product Requirements (v1)

Status: approved plan, 2026-11-27. Technical design: [TRD.md](TRD.md). Build plan: [../PLAN.md](../PLAN.md).

## 1. Product

Krudex is a public online course platform. Anyone can browse the catalog and sign up to learn for free. Approved instructors build and publish courses. Admins moderate people and content.

**Goal of v1:** a learner can find a course, take it start to finish (video, reading, quizzes, assignments), and earn a verifiable certificate; an instructor can build, publish, grade and measure a course; an admin can keep the platform healthy. Everything runs on real data, with no mocked flows.

## 2. Roles

| Role | How you get it | Can do |
|---|---|---|
| Visitor | Not signed in | Browse landing and catalog, open course pages, play preview lessons, verify a certificate |
| Learner | Sign up (default role) | Everything a visitor can, plus enroll, learn, take notes, take quizzes, submit assignments, earn certificates, apply to teach |
| Instructor | Learner whose application an admin approves | Everything a learner can, plus create and edit **own** courses, submit them for review, grade submissions on own courses, see own students and analytics |
| Admin | Set by another admin (first admin from seed) | Everything, plus manage users and roles, suspend accounts, moderate courses, decide instructor applications, view platform reports |

A suspended user can sign in and read but cannot write anything.

## 3. Scope

### In v1
Catalog and search · course pages with preview · email/password and magic-link auth · onboarding · learner dashboard · course player (video, article, resources, notes, progress, resume) · quizzes · assignments · completion, certificates and public verification · derived badges · apply to teach · instructor studio (course builder, media upload, quiz builder, review submission, grading, roster, analytics) · admin (users, moderation, applications, reports, audit log) · in-app notifications · coding exercises that run in the browser (JavaScript, Python) with animations · lesson questions and answers · course announcements · grades, notes search, bookmarks and saved courses · calendar with due dates and finish dates · course ratings and reviews · profile and theme settings · light and dark themes.

### Not in v1
Payments or paid courses (planned next, D11) · general forums (questions belong to a lesson) · live classes · cohorts · multiple organisations · translations · SCORM/xAPI · email notifications (only auth emails) · WYSIWYG editor (Markdown with preview instead) · video transcoding / adaptive streaming · social login.

## 4. Decisions on gaps

| # | Question | Decision |
|---|---|---|
| D1 | How does someone become an instructor? | Apply on `/teach`; an admin approves or declines with a note |
| D2 | How are courses moderated? | Draft → submitted for review → admin publishes or returns with a note. Edits to an already published course go live without re-review |
| D3 | When is a course complete? | Every lesson is complete: video watched ≥ 90% or marked done; article marked done; quiz passed; assignment submitted (grading does not block the certificate); coding exercise passes all its tests |
| D4 | Where do videos live? | Uploaded MP4/WebM in private storage played through short-lived signed links, or a YouTube/Vimeo link |
| D5 | What is a certificate? | A printable page (save as PDF from the browser) with a public verification link and QR code |
| D6 | Badges | Computed from activity, not stored: first lesson, 7-day streak, perfect quiz, course complete |
| D7 | Where does learner code run? | In the learner's own browser, in a worker the page can stop. Nothing runs on the server, so a pass is self-reported, like "Mark complete" on an article |
| D8 | Exercise content | Classic algorithm problems in our own wording, with our own function names and test data. Nothing is copied or lightly reworded from other sites |
| D9 | Late work | Due dates are guidance. Late work is accepted and marked late |
| D10 | Leaving a course | Allowed until it is complete. Progress, notes and code are kept and return on re-enrolling |
| D11 | How does Krudex earn money? | Decided 2026-12-26. Every lesson stays free. A paid Pro plan sells what costs a person's time or helps in getting a job: human-graded assignments, a certificate backed by graded work, and interview preparation. Instructors are not paid a share |
| D12 | Where is Pro sold? | Decided 2026-12-26. India (₹, UPI and cards) and worldwide (USD) from its first day |
| D13 | Whose name is on a certificate? | The names and course title from the day it was issued. Later changes to the profile or course do not alter it |

## 5. Requirements and acceptance criteria

Each ID maps to screens, actions and tables in the traceability matrix in [PLAN.md §3](../PLAN.md).

### Discovery
- **P-01 Landing and catalog.** Landing shows what Krudex is, a search box and featured categories. `/courses` lists published courses, 24 per page, with full-text search, filters (category, level, length: under 2 h / 2–6 h / over 6 h) and sort (newest, most enrolled). Filters live in the URL so a filtered view can be shared. No results shows a clear "Clear filters" action. Draft, in-review and archived courses never appear.
- **P-02 Course page.** Shows cover, title, summary, what you'll learn, level, total length, lesson count, instructor, and the full syllabus with lesson titles and durations. Lessons marked as preview play without signing in; other lessons show a lock.

### Account
- **P-03 Auth.** Sign up with name, email, password (min 8 chars); email confirmation required. Log in with password or magic link. Forgot-password flow. Sign out from any page. Errors say what went wrong and what to do ("That email already has an account — log in instead").
- **P-04 Onboarding.** After first sign-in: choose interests (categories, at least one) and a weekly goal (30/60/120/180 minutes). Can be skipped; can be changed later in settings.
- **P-26 Profile and settings.** Change name, bio, avatar (image ≤ 5 MB), interests, weekly goal, theme (system/light/dark), password.

### Learning
- **P-05 Dashboard.** Shows: continue where you left off (last lesson, course progress), weekly goal progress, enrolled courses with % complete, courses recommended from interests (not already enrolled), earned badges, certificates. A new learner sees a helpful empty state pointing at the catalog.
- **P-06 Enroll.** One click on a published course. Signed-out visitors are sent to log in and returned to enroll. Enrolling twice is harmless. After enrolling the learner lands on the first lesson.
- **P-07 Player.** Curriculum rail with completion ticks; main content; Notes and Resources panel; Prev/Next; course progress in the header; focus mode; keyboard shortcuts (J/K prev/next, N notes, F focus, Space play/pause). Works at phone width (rails become sheets). Only enrolled learners, the course owner and admins can open non-preview lessons; anyone else gets a "Enroll to continue" screen.
- **P-08 Notes.** Add a note on any lesson; video notes record the current time and clicking one seeks there. Delete own notes. Notes are private to the learner.
- **P-09 Progress.** Video position saved every 10 s, on pause and on leaving the tab; reopening resumes there. Completion rules per D3. Course % = completed lessons / total lessons. Reopening a course returns to the last lesson.
- **P-10 Quizzes.** Question types: single choice, multiple choice, true/false. Learner answers, submits, sees score and per-question right/wrong with explanation. Pass mark and max attempts set by the instructor (0 = unlimited). Correct answers are never sent to the browser before submission.
- **P-11 Assignments.** Brief in Markdown. Learner submits text, a file (PDF, ZIP, image, ≤ 25 MB), or both. Can edit the submission until it is graded. Sees grade and feedback once graded.
- **P-12 Certificates.** Issued automatically when a course is complete. Page shows learner name, course, instructor, date, verification code and QR. Print/save as PDF. `/verify/[code]` is public and shows only name, course and issue date, or "No certificate with this code".
- **P-13 Badges.** Shown on the dashboard; locked badges show how to earn them.
- **P-27 Coding exercises.** Problem, examples, animation, hints (one at a time) and solution beside an editor. JavaScript and Python. Run shows each test's input, expected and actual result, and printed output. Endless loops are stopped. Code is saved as the learner types. Passing every test completes the lesson.
- **P-28 Questions.** Ask on a lesson, reply, mark resolved. Visible to enrolled learners, the instructor and admins. The instructor is notified of questions, the asker of replies; `/studio/questions` lists open ones.
- **P-29 Announcements.** The instructor posts to a course; every enrolled learner gets a notification and sees it on the course's My learning page.
- **P-30 My learning.** All enrolled courses, grades (best quiz scores, assignment grades and feedback), searchable notes, saved courses and bookmarked lessons, leave a course.
- **P-31 Calendar.** Assignment due dates (days after enrolling, set by the instructor), the learner's finish date per course and study days, with lessons needed per study day. The dashboard lists what is next.
- **P-32 Reviews.** Enrolled learners rate a course 1–5 with optional text, and can edit or delete it. Reviews are public with the author's name. The catalog shows and sorts by rating.

### Support, policies and discovery
- **P-33 Contact.** `/contact` works without an account and while suspended. Name, email, topic and message; a mistake never clears what was typed. At most 5 messages per address per day. Admins get a notification and see messages at `/admin/messages`, oldest first, reply from their own email app and mark them answered or reopen them.
- **P-34 Policies.** `/privacy` and `/terms` describe only what the software does. They are marked as drafts, kept out of search results and not linked from sign-up until every value in `src/lib/business.ts` is filled in.
- **P-35 Search and sharing.** Published courses are in `/sitemap.xml`, have a canonical address, course facts search engines can read (schema.org) and their own link preview image. Drafts and signed-in areas are not listed.

### Teaching
- **P-14 Apply to teach.** Form: headline, areas of expertise, optional link to past work. One pending application at a time. Applicant sees status; gets a notification on decision.
- **P-15 Course builder.** Create a course (title, slug, subtitle, summary, outcomes, category, level, cover image or generated cover). Add, rename, delete and reorder modules and lessons by drag and drop or keyboard. Lesson kinds: video, article, quiz, assignment, coding exercise. Mark lessons as preview. Preview the course as a learner.
- **P-16 Media upload.** Video (MP4/WebM ≤ 500 MB locally), cover images, lesson resources (PDF/ZIP/images ≤ 25 MB). Upload shows progress and can be cancelled; wrong type or size is rejected before upload with a clear message.
- **P-17 Quiz builder.** Add, edit, reorder and delete questions and options; mark correct answers; add an explanation; set pass mark and max attempts.
- **P-18 Submit for review.** Allowed only when the course has at least one module, every lesson has content, and a cover is set; the checklist shows what is missing. Returned courses show the admin's note.
- **P-19 Grading.** Queue of ungraded submissions across own courses, oldest first. Grade 0–100 plus written feedback. The learner gets a notification.
- **P-20 Students and analytics.** Roster per course with progress %, last active, quiz average; search; CSV export. Analytics: enrollments over time, completion rate, drop-off per lesson, quiz score distribution.

### Administration
- **P-21 Users.** Search and filter by role and status; change role; suspend and restore. Every change is recorded in the audit log. An admin cannot remove their own admin role.
- **P-22 Course moderation.** Queue of courses in review; preview; publish, return with note, or archive any course. The instructor is notified.
- **P-23 Applications.** List pending applications; approve (role becomes instructor) or decline with note.
- **P-24 Reports.** Signups per week, enrollments, completions, top courses by enrollment and completion, active learners in the last 7 and 30 days.
- **P-25 Notifications.** Bell with unread count; list with mark read / mark all read. Triggered by: application decided, course published or returned, submission graded, certificate issued.

## 6. Quality requirements

- **Accessibility:** WCAG 2.1 AA in light and dark themes; full keyboard use with visible focus; every control labelled; respects reduced motion.
- **Responsive:** usable from 360 px wide with no horizontal scroll, through tablet, to wide desktop.
- **States:** every screen has designed loading, empty, error, and no-permission states, and handles long text and long lists.
- **Content:** real, plausible copy everywhere, including seed data.
- **Security:** learners see only content they are enrolled in; instructors change only their own courses; access is enforced in the database (row-level security), not only in the UI; no secrets in the repo.
- **Performance targets:** catalog and dashboard render first content in under 1.5 s on a local build; Lighthouse performance ≥ 90 on landing and catalog.

## 7. Success measures for v1

- Each of the three role journeys in PLAN.md Phase 3 and 4 passes as an automated end-to-end test against the real database.
- Every requirement above is marked verified in the Phase 6 audit, or listed as not verified with the reason.
