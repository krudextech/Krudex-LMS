# Krudex

A free, public learning platform: learners take courses (video, articles, quizzes, assignments) and earn certificates anyone can verify; approved instructors build and publish courses in the Studio; admins moderate people and content.

Built with Next.js 16, Supabase (Postgres, Auth, Storage, row-level security) and Tailwind CSS 4. Product scope: [docs/PRD.md](docs/PRD.md). Technical design: [docs/TRD.md](docs/TRD.md). Build plan and design system: [PLAN.md](PLAN.md). Working rules for contributors and AI agents: [AGENTS.md](AGENTS.md).

## Run it locally

Needs Node 20+, pnpm and Docker (running).

```powershell
pnpm install
pnpm db:start
```

Copy `.env.example` to `.env.local`, fill `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` from `pnpm exec supabase status -o env` (`ANON_KEY`, `SERVICE_ROLE_KEY`), and choose any `SEED_PASSWORD`. Then:

```powershell
pnpm seed
pnpm dev
```

Open http://localhost:3100. Emails sent by the app (sign-up confirmation, magic links, password resets) appear in Mailpit at http://127.0.0.1:55424. Supabase Studio is at http://127.0.0.1:55423.

## Demo accounts

All use the `SEED_PASSWORD` you set.

| Role | Email | What to try |
|---|---|---|
| Admin | ngozi.adebayo@example.com | Publish the course in review, approve the instructor application, suspend a user, reports |
| Instructor | priya.raman@example.com | Studio, curriculum builder, quiz builder, grading queue, analytics |
| Learner | amara.okonkwo@example.com | Dashboard, a completed course with a certificate |
| Learner | kenji.watanabe@example.com | A course in progress with an ungraded assignment |
| Learner | chiara.bellini@example.com | Pending instructor application |
| Learner | daniel.osei@example.com | Brand-new account (onboarding, empty states) |
| Learner | zainab.khan@example.com | Suspended account (read-only) |

## Checks

| What | Command |
|---|---|
| Typecheck | `pnpm typecheck` |
| Lint | `pnpm lint` |
| Unit tests | `pnpm test` |
| Database security tests (pgTAP) | `pnpm test:db` |
| End-to-end tests (uses your installed Chrome; reseeds demo data) | `pnpm test:e2e` |
| Design token contrast (WCAG AA) | `pnpm check:contrast` |
| Production build | `pnpm build` |
