# Krudex UI polish and motion — Stage 2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give every other screen the stage-1 finish: richer landing content, catalog/course-page motion, auth and verify brand moments, a fixed dashboard, quiet player feedback, denser Studio/Admin tables, and one shared motion layer for menus, dialogs, toasts, skeletons and lists. Stage-1 parked items first.

**Architecture:** Still CSS-first. New keyframes/utility classes in `src/styles/motion.css`, one token in `tokens.css`. Radix `Presence` waits for a CSS `animation` before unmounting, so `data-state="closed"` keyframes give real exits with no JS library. SVG draw-ins use `pathLength="1"` + `stroke-dasharray: 1` + animated `stroke-dashoffset`. Count-up is CSS-only via a registered `@property` integer (renders the final number without JS). Only three client islands (`TiltCard`, `RingsSeen`, `GoalShimmer`), each < 40 lines, writing to the DOM directly without React state.

**Tech Stack:** Next.js 16 App Router (`cacheComponents`), React 19, Tailwind CSS 4, Radix, dnd-kit, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-11-30-ui-polish-and-motion-design.md`. Stage 1 plan (its Global Constraints still apply): `docs/superpowers/plans/2026-11-30-ui-polish-and-motion.md`.

**Dropped, with reason:** View Transitions cover morph — `node_modules/next/dist/docs/01-app/02-guides/view-transitions.md` says the morph only plays when the destination renders in the same commit; `/courses/[slug]` has `loading.tsx` and reads the session via `connection()`, so it always suspends first and no pair forms. **`motion` library not added** — no task needs springs, layout animation or JS-driven exits (Radix Presence + keyframes; tilt via CSS variable + transition; dnd-kit has its own WAAPI drop animation).

## Global Constraints (stage 2 additions; all stage-1 constraints still apply)

- Draw-ins: animating `stroke-dashoffset` is allowed for SVG draw-ins (paint only), only on elements that opt in with `pathLength="1"`.
- Overlays enter in `var(--duration-base)` (200 ms) and exit in `var(--duration-fast)` (120 ms); exits always faster than enters.
- Reduced motion: overlays (menus, tooltips, dialogs, sheets, toasts) use a plain `krx-fade` 150 ms on enter and no exit animation (Presence unmounts at once). Everything else (lists, rings, shimmer, tilt, count-up, draw-ins, tick pulse, stamp) is static — except the verify stamp, which fades in 200 ms like the stage-1 hero.
- In-app animations ≤ 300 ms each. Owner-overridable ruling: the two earned moments (course-complete dialog sequence, weekly-goal shimmer) may run up to 600 ms total, once per event; no single movement in them > 300 ms except the 600 ms shimmer sweep.
- Nothing in the player animates on lesson open. Player feedback only for a completion that happens while the current lesson is mounted.
- New e2e: public checks in `e2e/smoke.spec.ts` (desktop + Pixel 7); in-app and primitive checks in a new `e2e/motion.spec.ts` (desktop only per `playwright.config.ts`). Role/name selectors; a class or `data-` selector only under a role-located container and only to read animation state.
- No commits (owner commits when asked). Subagents never edit `AGENTS.md`.

## Review Focus (stage 2)

1. **Lesson navigation stays still** — J/K, Prev/Next and opening an already-completed lesson start no animation; only a completion during the current mount animates. → Task 14 `"lesson navigation runs no animations"`.
2. **Exit animations vs unmount** — after close, a dialog/menu/toast really leaves the DOM and stops intercepting clicks, including reduced motion and toast swipe/timeout. → Task 8 `"overlays exit faster than they enter"`, `"reduced motion: overlays fade in and leave at once"`.
3. **Blocked storage** — if `localStorage` throws, the dashboard still renders and the theme pre-paint still applies. → Task 13 `claimFirstView` unit tests + `e2e/theme.spec.ts` green.
4. **Landing semantics** — the certificate showcase renders `CertificateFace` (contains an `<h1>`); the landing must keep exactly one h1, and the new CTA must not reuse "Start learning free" (strict smoke locator). → Task 10 `"landing has one h1 and the showcase is decorative"`.
5. **Continue card fill** — uploaded or generated cover, long title, phone width: only the right (art) side may crop; no horizontal scroll at 375 px. → Task 13 `"continue card cover fills its column"` (1440 + 390) + unit test for `preserveAspectRatio`.

---

### Task 7: Stage-1 parked fixes, distinct category hues, "before" screenshots

**Files:**
- Modify: `src/styles/motion.css`, `src/styles/tokens.css`, `src/components/art/random.ts`, `src/components/art/random.test.ts`, `src/components/art/course-cover.tsx`, `src/components/art/course-cover.test.ts`, `e2e/theme.spec.ts`, `e2e/smoke.spec.ts`

**Interfaces:**
- Produces: `hashString(s: string): number` in `random.ts` (the 31-multiplier unsigned hash moved out of `coverPaletteIndex`); `CATEGORY_PALETTE: Readonly<Record<string, number>>` in `course-cover.tsx`; `coverPaletteIndex` keeps its signature.

Design:
- Hue map keyed by lower-cased, trimmed category **name** (covers receive `categoryName`): `{ data: 0, writing: 1, "web development": 2, business: 3, design: 4, product: 5 }` (the six seeded categories, `scripts/seed-data.ts`). Other names → `hashString(key) % COVER_PALETTE.length`; missing name → seed, as today.
- Hero mask: `.krx-hero-lines` `mask-image: linear-gradient(to bottom, transparent 6.7%, #000 30%, #000 70%, transparent 86.7%)`; comment: "lines span y −20..130 (150 units), the viewBox shows −10..110: (−10+20)/150 = 6.7%, (110+20)/150 = 86.7%".
- Print: in `@media print` block of `tokens.css` add `--overlay: rgb(0 0 0 / 0.5);`.

- [ ] **Step 0: Before screenshots** (before any stage-2 change): `/`, `/courses`, `/courses/sql-for-product-analysts`, `/login`, `/verify/<a seeded certificate code>`, and signed in: `/dashboard` (amara.okonkwo), a player lesson, `/studio`, `/admin/users` — 390 and 1440, light and dark — into `C:\dev\krudex-lms\.superpowers\sdd\2026-11-30-ui-polish-and-motion\shots\before\`.
- [ ] **Step 1: Failing tests.** `random.test.ts`: `hashString("data") === hashString("data")`, `hashString("a") !== hashString("b")`, integer ≥ 0. `course-cover.test.ts`: `"the six seeded categories get six different hues"` (Data, Design, Web Development, Product, Writing, Business → `Set` size 6); `"the hue map ignores case and spaces"` (`coverPaletteIndex(" Web Development ", 1) === CATEGORY_PALETTE["web development"]`); `"other categories fall back to the hash"` (`coverPaletteIndex("Cooking", 3) === hashString("cooking") % COVER_PALETTE.length`). `theme.spec.ts` print test: `--overlay` read before `emulateMedia({ media: "print" })` (dark value) differs from after. `smoke.spec.ts` reduced-motion hero test: `[data-hero-mark] .krx-hero-lines` computed `maskImage` contains `"86.7%"`.
- [ ] **Step 2: Run** `pnpm test src/components/art; pnpm test:e2e e2e/theme.spec.ts e2e/smoke.spec.ts` → new tests FAIL.
- [ ] **Step 3: Implement.** `"courses in the same category share a hue"` must stay green.
- [ ] **Step 4: Run** same → PASS; `pnpm check:contrast` → PASS.

### Task 8: Overlay motion — menus, tooltips, dialogs, sheets, toasts

**Files:**
- Modify: `src/styles/motion.css`, `src/components/ui/dropdown-menu.tsx`, `tooltip.tsx`, `dialog.tsx`, `sheet.tsx`, `toast.tsx`
- Create: `e2e/motion.spec.ts`

**Interfaces:**
- Produces classes `krx-pop` (scale+fade from its `transform-origin`, by `data-state`), `krx-overlay`, `krx-sheet` (reads `--krx-sheet-from`), `krx-toast`; keyframes `krx-pop-in`, `krx-pop-out`, `krx-fade-out`, `krx-sheet-in`, `krx-sheet-out`, `krx-toast-in`, `krx-toast-out`, `krx-toast-swipe-out` (`krx-fade` exists). `useToast()` keeps its API (`toast`, `dismiss`).

Design (exact values):
- `.krx-pop[data-state="open"], [data-state="delayed-open"]` → `animation: krx-pop-in var(--duration-base) var(--ease-out)`; `[data-state="closed"]` → `animation: krx-pop-out var(--duration-fast) var(--ease-out) forwards`. `krx-pop-in` from `{ opacity: 0; transform: scale(0.96) }`; `krx-pop-out` to the same. Tooltip `instant-open` gets no animation.
- Origins: dropdown content `origin-(--radix-dropdown-menu-content-transform-origin)`; tooltip `origin-(--radix-tooltip-content-transform-origin)`. Dialog content stays centred (Tailwind 4 `-translate-*` sets `translate`, keyframes use `transform`, they compose).
- Dialog: `overlayClasses` → `"fixed inset-0 z-50 bg-overlay krx-overlay"` (drop `transition-opacity … starting:`); content drops its `transition-opacity … starting:` classes and gains `krx-pop`. `.krx-overlay` open → `krx-fade var(--duration-base)`; closed → `krx-fade-out var(--duration-fast) forwards`.
- Sheet: replace every `starting:…translate-*` with `--krx-sheet-from`: `right`: `max-sm:[--krx-sheet-from:translateY(100%)] sm:[--krx-sheet-from:translateX(100%)]`; `left`: `[--krx-sheet-from:translateX(-100%)]`; `bottom`: `[--krx-sheet-from:translateY(100%)]`. Remove `transition-transform …`, add `krx-sheet`. Open → `krx-sheet-in var(--duration-base) var(--ease-drawer)` (from `transform: var(--krx-sheet-from)`); closed → `krx-sheet-out var(--duration-fast) var(--ease-drawer) forwards`.
- Toast: store items become `ToastItem & { open: boolean }`; `dismiss(id)` sets `open: false` (Presence runs the exit); `toast()` prunes closed items first: `[...items.filter((i) => i.open), next]`. Root `open={open}`, `onOpenChange={(o) => { if (!o) dismiss(id); }}`. Replace Tailwind translate/`starting:`/`data-[swipe=…]` classes with `krx-toast`. CSS: `[data-state=open]` → `krx-toast-in var(--duration-base) var(--ease-out)` from `{ opacity: 0; transform: translateY(100%) }`; `[data-state=closed]` → `krx-toast-out var(--duration-fast) var(--ease-out) forwards` to the same; `[data-swipe=move]` → `transform: translateX(var(--radix-toast-swipe-move-x))`; `[data-swipe=cancel]` → `transform: translateX(0); transition: transform var(--duration-base) var(--ease-out)`; `[data-swipe=end]` → `krx-toast-swipe-out var(--duration-fast) var(--ease-out) forwards` from `translateX(var(--radix-toast-swipe-end-x))` to `{ transform: translateX(100%); opacity: 0 }`.
- Reduced motion: `.krx-pop, .krx-overlay, .krx-sheet, .krx-toast` open → `animation: krx-fade 150ms var(--ease-out)`; closed → `animation: none`.

- [ ] **Step 1: Failing tests** in `e2e/motion.spec.ts` on `/dev/kitchen-sink` (read trigger names from `src/app/dev/kitchen-sink/page.tsx` and its demos):
  - `"overlays exit faster than they enter"`: open the dialog (e.g. button "Grade submission"); `getByRole("dialog")` computed `animationName` `"krx-pop-in"`, `animationDuration` `"0.2s"`. In one `page.evaluate`: dispatch Escape keydown on `document.activeElement`, await one rAF, read name/duration → `"krx-pop-out"`, `"0.12s"`; then `toBeHidden()`. Repeat for the dropdown (`getByRole("menu")`), asserting `--radix-dropdown-menu-content-transform-origin` is non-empty.
  - `"toasts slide up and leave the same way"`: trigger the demo toast "Note saved"; `getByRole("status").filter({ hasText: "Note saved" })` `animationName` `"krx-toast-in"`; click "Dismiss notification" → `"krx-toast-out"` within one rAF → hidden.
  - `"reduced motion: overlays fade in and leave at once"`: `emulateMedia({ reducedMotion: "reduce" })`; dialog `animationName` `"krx-fade"`, no scale ≠ 1 in its transform; after Escape hidden within 100 ms (`toBeHidden({ timeout: 100 })`).
  (If reading exit state within one rAF proves flaky, assert the closed-state computed animation via the `[data-state="closed"]` rule instead and record it in the report.)
- [ ] **Step 2: Run** `pnpm exec playwright test e2e/motion.spec.ts --project=desktop` → FAIL.
- [ ] **Step 3: Implement.** Read Radix Toast swipe attributes in `node_modules/radix-ui` first.
- [ ] **Step 4: Run** `e2e/motion.spec.ts` → PASS; `pnpm test:e2e e2e/journeys` → green (grading and lifecycle journeys use dialogs and toasts).

### Task 9: Loading and list motion — skeleton shimmer, list stagger, draw-in utility

**Files:**
- Modify: `src/styles/tokens.css`, `src/styles/motion.css`, `src/components/ui/skeleton.tsx`, `src/features/catalog/components/catalog-results.tsx`, `src/features/dashboard/components/courses-sections.tsx`, `src/features/notifications/components/notification-controls.tsx` (+ caller `src/app/(app)/notifications/page.tsx`), `src/features/studio/components/course-list.tsx`
- Create: `src/lib/motion.ts`, `src/lib/motion.test.ts`

**Interfaces:**
- Produces in `src/lib/motion.ts`: `staggerProps(i: number): { className?: string; style?: CSSProperties }` → `{ className: "krx-stagger", style: { "--i": i } }` when `i < 8`, else `{}`; `EASE_DRAWER = "cubic-bezier(0.32, 0.72, 0, 1)"` (comment: "mirrors --ease-drawer; the Web Animations API cannot read CSS variables").
- Token `--stagger-list: 30ms` (0ms under reduced motion). Classes `krx-shimmer`, `krx-stagger`, `krx-draw`; keyframes `krx-shimmer`, `krx-rise`, `krx-dash`.
- Row components gain `index: number`: dashboard `CourseRow`, the notification `<li>` component, the studio course row.

Design:
- Skeleton: replace `animate-pulse … motion-reduce:animate-none` with `krx-shimmer relative overflow-hidden`. `.krx-shimmer::after { content: ""; position: absolute; inset: 0; transform: translateX(-100%); background: linear-gradient(90deg, transparent, color-mix(in srgb, var(--text) 6%, transparent), transparent); animation: krx-shimmer 1.6s linear infinite }`; `krx-shimmer` to `translateX(100%)`. Ambient loading indicator → exempt from 300 ms. Reduced motion: `::after { display: none }`.
- Stagger: `.krx-stagger { animation: krx-rise var(--duration-base) var(--ease-out) calc(var(--i, 0) * var(--stagger-list)) backwards }`; `krx-rise` from `{ opacity: 0; transform: translateY(8px) }`. Reduced motion: `animation: none`. In `CatalogResults` wrap each card: `<div key {...staggerProps(i)}><CourseCard … /></div>`; on the other three lists spread on the `<li>`.
- Draw-in: `.krx-draw [pathLength] { stroke-dasharray: 1; animation: krx-dash var(--krx-draw-duration, 300ms) var(--ease-in-out) var(--krx-delay, 0ms) both }`; `krx-dash` from `{ stroke-dashoffset: 1 }`. Reduced motion: `animation: none`.

- [ ] **Step 1: Failing tests.** `motion.test.ts`: `staggerProps(0)`/`(7)` carry `krx-stagger` and `--i`; `staggerProps(8)` → `{}`; `"EASE_DRAWER matches the token"` (read `src/styles/tokens.css` with `fs`, contains `--ease-drawer: ${EASE_DRAWER}`). `motion.spec.ts`: `"skeletons shimmer linearly"` (kitchen-sink skeleton sample: `::after` `animationName` `"krx-shimmer"`, timing `"linear"`; reduced motion `display` `"none"`); `"dashboard lists stagger in once"` (amara.okonkwo; region "My courses" first `listitem` `animationName` `"krx-rise"`; reduced motion `"none"`).
- [ ] **Step 2: Run** `pnpm test src/lib/motion.test.ts; pnpm exec playwright test e2e/motion.spec.ts --project=desktop` → FAIL.
- [ ] **Step 3: Implement.** Grep for remaining `animate-pulse` on skeleton-like blocks; leave non-skeleton uses.
- [ ] **Step 4: Run** both → PASS; `pnpm test:e2e e2e/smoke.spec.ts` → green.

### Task 10: Landing content — category strip, illustrated steps, certificate showcase, closing CTA

**Files:**
- Modify: `src/features/catalog/queries.ts` (`getFeaturedCategories`), `src/features/catalog/components/home-sections.tsx`, `src/app/(marketing)/page.tsx`, `src/styles/motion.css`, `e2e/smoke.spec.ts`

**Interfaces:**
- Consumes: `CourseThumb`; `OnboardingInterests`, `HeroStudy`, `EmptyCertificates` from `@/components/art`; `CertificateFace` from `@/features/certificates/components/certificate-face`; `revealProps` (local).
- Produces: `getFeaturedCategories(limit = 6)` → `{ slug, name, glyph, courseCount, preview: { title: string; coverPath: string | null; coverSeed: number } }[]` — still one `course_cards` query selecting `category_slug, title, cover_path, cover_seed`, ordered by `enrollment_count desc`, first row per slug = `preview`. Class `krx-tilt-in`.

Design:
- Category strip `<ul>`: `grid auto-cols-[minmax(13rem,1fr)] grid-flow-col gap-4 overflow-x-auto snap-x snap-mandatory pb-2 sm:grid-flow-row sm:grid-cols-3 sm:overflow-visible lg:grid-cols-6` (phones: the `ul` scrolls, not the document). Each tile one `<Link>` with `krx-lift snap-start rounded-card border … overflow-hidden`: `krx-cover` wrapper with `<CourseThumb … preview />`, then `CategoryIcon` + name + "N course(s)". Keep `revealProps(i)` on each `<li>`. `CategoriesSkeleton` → six `aspect-video` tiles + two lines.
- How Krudex works: each `<li>` gets `revealProps(i)` and an illustration above its number (`className="h-auto w-40 text-text"`): 1 `OnboardingInterests`, 2 `HeroStudy`, 3 `EmptyCertificates`. Copy unchanged.
- Certificate showcase (new section after "How Krudex works"): `<h2 id="showcase-heading">Certificates anyone can check</h2>`, one paragraph, `<Button asChild variant="secondary"><Link href="/verify">Check a certificate</Link></Button>`; `<figure>` → `<div aria-hidden="true" inert className="krx-tilt-in">` → `<CertificateFace cert={SAMPLE_CERTIFICATE} learnerName="Rosa Lindqvist" />` + `<figcaption className="text-sm text-muted">Sample certificate for a fictional learner.</figcaption>`. `SAMPLE_CERTIFICATE = { code: "4F2A9C1E07", issuedAt: "2026-10-14T00:00:00Z", courseTitle: "SQL for Product Analysts", coverSeed: 1234, instructorName: <that course's seeded instructor from seed-data.ts> }` (match `CertificateFace`'s real prop type). The aria-hidden wrapper keeps the face's `<h1>` out of the accessibility tree; if axe or the one-h1 test still sees it, render the face's heading as non-heading via an existing prop or report BLOCKED. `.krx-tilt-in` inside the same `@supports (animation-timeline: view())` block as `.krx-reveal`: `animation: krx-tilt-in auto var(--ease-out) backwards; animation-timeline: view(); animation-range: entry 0% entry 60%`; `krx-tilt-in` from `{ opacity: 0; transform: perspective(1200px) rotateX(14deg) translateY(24px) }`. Reduced motion: `animation-name: krx-fade`.
- Closing CTA band (last section): `<section aria-labelledby="cta-heading" className="krx-reveal border-t border-border bg-[radial-gradient(60%_80%_at_50%_0%,var(--accent-soft),transparent)]">`, heading "Your next skill starts with one lesson", `<Button asChild size="lg"><Link href="/signup">Create your free account</Link></Button>`.

- [ ] **Step 1: Failing tests** in `smoke.spec.ts`: `"the category strip shows real counts"` (`getByRole("link", { name: /^Data\b.*\d+ courses?/ })` visible; click → `/courses?category=data` shows the same count; `hasNoHorizontalOverflow`); `"how Krudex works has three illustrated steps"` (region has 3 `listitem`s with h3s "Pick a course", "Learn at your pace", "Earn a certificate"); `"landing has one h1 and the showcase is decorative"` (h1 count 1; heading "Certificates anyone can check" visible; text "Sample certificate for a fictional learner." visible; link "Create your free account" href `/signup`); existing reduced-motion reveal test: showcase `.krx-tilt-in` opacity `"1"`, transform `"none"` after scrolling into view.
- [ ] **Step 2: Run** `pnpm test:e2e e2e/smoke.spec.ts` → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** smoke → PASS (incl. `"visible without scrolling animations"`, whose deleted `@supports` block now also holds `.krx-tilt-in`); `pnpm exec playwright test e2e/audit.spec.ts --project=desktop` → clean; `pnpm build` → succeeds.

### Task 11: Catalog and course page — filter bar polish, count-up, card tilt

**Files:**
- Modify: `src/features/catalog/components/catalog-filters.tsx`, `course-card.tsx`, `catalog-results.tsx`, `home-sections.tsx`, `src/app/(marketing)/courses/[slug]/page.tsx`, `src/styles/motion.css`, `e2e/smoke.spec.ts`
- Create: `src/features/catalog/components/tilt-card.tsx`, `src/features/catalog/components/tilt.ts`, `src/features/catalog/components/tilt.test.ts`, `src/components/ui/count-up.tsx` (export from `src/components/ui/index.ts`)

**Interfaces:**
- `tiltFor(x: number, y: number, rect: { left: number; top: number; width: number; height: number }, max = 4): { rx: number; ry: number }` — pointer normalised to [−1, 1] from rect centre, clamped; `rx = -ny * max`, `ry = nx * max`; zero-size rect → `{ rx: 0, ry: 0 }`.
- `TiltCard({ children }: { children: ReactNode })` client: on `pointermove` only if `e.pointerType === "mouse"`, `matchMedia("(hover: hover) and (pointer: fine)")` matches and reduced motion is off, sets `--rx`/`--ry` (deg) via `style.setProperty` on its own element; `pointerleave` resets to `0deg`. No React state.
- `CourseCard` prop `tilt?: boolean` (default false) wraps the `<article>` in `<TiltCard>`; `PopularCourses` and `CatalogResults` pass `tilt`, dashboard does not.
- `CountUp({ value }: { value: number })` server: `<span className="sr-only">{formatted}</span><span aria-hidden="true" className="krx-count tabular-nums" style={{ "--krx-to": value }} />`; for `value >= 1000` plain formatted text instead.

Design:
- Tilt CSS inside `@media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)`: `.krx-tilt { transform: perspective(900px) rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg)); transition: transform var(--duration-base) var(--ease-out) }`; no rule outside. Tilt on the wrapper; `krx-lift` stays on `<article>`.
- Count-up: `@property --krx-n { syntax: "<integer>"; inherits: false; initial-value: 0 }`; `.krx-count { --krx-n: var(--krx-to); counter-reset: krx-n var(--krx-n); animation: krx-count var(--duration-reveal) var(--ease-out) }`; `.krx-count::after { content: counter(krx-n) }`; `krx-count` from `{ --krx-n: 0 }`. Reduced motion `animation: none`. Course page header: `<CountUp value={course.lessonCount} /> lesson(s)` and `<CountUp value={course.enrollment_count} /> learner(s)` (use the real field names). Card meta keeps `learnersLabel`.
- Filter bar: `summary` `rounded-control` → `rounded-pill`, chevron `duration-[var(--duration-fast)] ease-out`; from `sm` the filter grid sits in a panel `sm:rounded-card sm:border sm:border-border sm:bg-surface sm:p-4`; result count `tabular-nums`; chips `transition-colors duration-[var(--duration-fast)]`. Still a GET form working without JS.

- [ ] **Step 1: Failing tests.** `tilt.test.ts`: centre → `{0,0}`; middle of right edge → `ry` 4, `rx` 0; middle of top edge → `rx` 4; outside point clamps to ±4; zero-size rect → `{0,0}` and no `NaN`. `smoke.spec.ts`: `"course page counts up to the real numbers"` (on `/courses/sql-for-product-analysts` the header item containing "lessons" matches `/^\d+ lessons?/` as accessible text; after 800 ms `.krx-count` computed `--krx-n` equals the sr-only number; reduced motion: equal at once, `getAnimations().length` 0); `"course cards tilt toward a fine pointer only"` (desktop, `test.skip(isMobile)` where needed: hover top-right of first card in region "Popular right now" → wrapper computed `transform` not `"none"`; on phone and under reduced motion `"none"`); `"filters stay usable at every width"` (desktop: combobox "Category" visible without clicking; phone: hidden until "Filters" clicked).
- [ ] **Step 2: Run** `pnpm test src/features/catalog; pnpm test:e2e e2e/smoke.spec.ts` → FAIL.
- [ ] **Step 3: Implement.** Verify in Chrome that the `@property` integer actually interpolates; if not, report rather than add JS.
- [ ] **Step 4: Run** both → PASS; audit desktop → clean.

### Task 12: Auth brand panel and verify page draw-in with stamp

**Files:**
- Modify: `src/app/(auth)/layout.tsx`, `src/app/(marketing)/verify/[code]/page.tsx`, `src/components/art/certificate-border.tsx`, `src/styles/motion.css`, `e2e/smoke.spec.ts`
- Create: `src/components/art/certificate-border.test.ts`

**Interfaces:**
- Consumes: `HeroMark`, `Tagline`, `hashString` (Task 7), `.krx-draw` (Task 9).
- Produces: every `<path>`, `<rect>`, `<circle>` in `CertificateBorder` gets `pathLength={1}` (no visual effect outside `.krx-draw`; print unchanged). Class `krx-stamp`.

Design:
- Auth: right panel replaces `HeroStudy` with `<HeroMark className="aspect-[4/3] w-full max-w-md" />`; keep the paragraph, then `<Tagline className="krx-hero-tagline" />`; panel `bg-surface-2` → `bg-surface`. Remove the `HeroStudy` import there only.
- Verify (success state): wrap the existing `Card` content in `<div className="krx-draw relative md:aspect-[1123/794] [--krx-draw-duration:900ms]">` containing `<CertificateBorder seed={hashString(code)} className="absolute inset-0 hidden size-full md:block" />` and the content box `md:absolute md:inset-x-[11%] md:inset-y-[13%]` (seed from code: `verify_certificate` returns no `cover_seed`; no schema change). Below `md` the plain card. Keep all existing text (badge "Verified certificate", learner-name h2, dl) — `e2e/journeys/course-lifecycle.spec.ts` relies on them.
- Stamp: `<span aria-hidden="true" className="krx-stamp absolute right-4 top-4 rounded-full border-2 border-success px-3 py-1 text-sm font-semibold uppercase tracking-widest text-success [--krx-stamp-delay:0ms] md:[--krx-stamp-delay:900ms]">Verified</span>`; final transform `rotate(-8deg)`; `krx-stamp` from `{ opacity: 0; transform: rotate(-8deg) scale(1.25) }`, `300ms var(--ease-out) var(--krx-stamp-delay) both`. Reduced motion: `krx-fade 200ms both`, no delay. Rosettes via `<use>` may not animate in every browser — acceptable.

- [ ] **Step 1: Failing tests.** `certificate-border.test.ts`: in `renderToStaticMarkup(<CertificateBorder seed={7} />)` every `<path`, `<rect`, `<circle` tag contains `pathLength="1"`. `smoke.spec.ts` (get a seeded certificate code via the existing e2e helpers/API or service-role query — no psql binary on this machine): `"auth pages show the brand mark beside the form"` (`/login`: `[data-hero-mark]` visible desktop, hidden phone); `"verify draws the frame, then stamps it"` (`/verify/<code>`: "Verified certificate" visible; after 1500 ms stamp `getByText("Verified", { exact: true })` opacity `"1"`; desktop: first frame path computed `strokeDashoffset` `"0"`/`"0px"`); `"verify with reduced motion shows everything at once"` (after 300 ms stamp opacity `"1"`; desktop: no animations on the first frame path).
- [ ] **Step 2: Run** `pnpm test src/components/art; pnpm test:e2e e2e/smoke.spec.ts` → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** both → PASS; `pnpm test:e2e e2e/theme.spec.ts` → green.

### Task 13: Dashboard — Continue card fill, weekly-goal overflow and shimmer, rings fill on first view

**Files:**
- Modify: `src/features/dashboard/components/continue-and-goal.tsx`, `src/features/dashboard/queries.ts` (`weekly` gains `weekStart`), `src/app/(app)/dashboard/page.tsx` (mount `<RingsSeen />`), `src/components/course-thumb.tsx`, `src/components/art/course-cover.tsx`, `src/components/art/illustrations.tsx` (`ArtSvg` gains `preserveAspectRatio`), `src/components/ui/progress-ring.tsx`, `src/app/layout.tsx` (pre-paint script), `src/styles/motion.css`, `src/components/art/course-cover.test.ts`, `e2e/motion.spec.ts`
- Create: `src/lib/first-view.ts`, `src/lib/first-view.test.ts`, `src/features/dashboard/weekly-goal.ts`, `src/features/dashboard/weekly-goal.test.ts`, `src/features/dashboard/components/first-view.tsx` (client: `RingsSeen`, `GoalShimmer`)

**Interfaces:**
- `src/lib/first-view.ts`: `RINGS_SEEN_KEY = "krudex-rings-seen"`; `claimFirstView(key: string, getStorage: () => Pick<Storage, "getItem" | "setItem"> = () => localStorage): boolean` — true and sets the key only if unset; any throw → false.
- `src/features/dashboard/weekly-goal.ts`: `weeklyGoalView(minutes: number, goalMin: number): { firstLap: number; secondLap: number; passed: boolean }`; laps in [0,1]; `secondLap = min(1, (minutes - goalMin) / goalMin)` once passed.
- `DashboardData["weekly"]` → `{ minutes; goalMin; weekStart: string }` (ISO from the existing `startOfWeekUtc(now)`).
- New props: `CourseThumb` `fill?: boolean`; `CourseCover` and `ArtSvg` `preserveAspectRatio?: string` (passed to `<svg>`).
- `RingsSeen()`: effect: `try { localStorage.setItem(RINGS_SEEN_KEY, "1") } catch {}`, then `setTimeout(() => { document.documentElement.dataset.ringsSeen = "" }, 400)` with cleanup.
- `GoalShimmer({ weekStart, passed })`: `<span ref aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-full" />`; effect: if `passed && claimFirstView(\`krudex-goal-shimmer:${weekStart}\`)` add class `krx-goal-shimmer` via `classList` (no setState).

Design:
- Continue card: `<Card as="section" className="grid min-w-0 overflow-hidden p-0 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:p-0">` (match `Card`'s real props). Cover cell `relative` with `<div aria-hidden className="aspect-video" />` and `<CourseThumb fill … className="absolute inset-0" />`. `fill`: img `size-full object-cover object-left rounded-none`; SVG `preserveAspectRatio="xMinYMid slice"` + `size-full rounded-none` (crop only the right/art side). Content column `p-4 sm:p-6`.
- Weekly goal: inline bar replaces `ProgressBar`: track `relative h-2 overflow-hidden rounded-full bg-surface-2`, first lap `bg-accent` at `firstLap`, second lap `absolute inset-y-0 left-0 bg-success` at `secondLap`, `<GoalShimmer>` on top. `role="progressbar"`, `aria-valuemin=0`, `aria-valuemax={goalMin}`, `aria-valuenow={Math.min(minutes, goalMin)}`, `aria-valuetext={\`${minutes} of ${goalMin} minutes\`}`, `aria-label="Weekly goal progress"`. Visible line `{minutes} / {goalMin} min`; status copy unchanged. `.krx-goal-shimmer::after`: band `color-mix(in srgb, var(--accent-fg) 35%, transparent)` from `translateX(-100%)` to `translateX(100%)`, `600ms var(--ease-in-out) 1`; reduced motion `display: none`.
- Rings: `ProgressRing` value circle gets `className="krx-ring …"` and `style={{ "--krx-ring-from": circumference }}`. CSS `:root:not([data-rings-seen]) .krx-ring { animation: krx-ring-fill calc(var(--duration-base) * 1.5) var(--ease-out) both }`, `krx-ring-fill` from `{ stroke-dashoffset: var(--krx-ring-from) }`; reduced motion `animation: none`. Root `themeScript`: add a separate `try{if(localStorage.getItem("krudex-rings-seen"))document.documentElement.dataset.ringsSeen=""}catch(e){}` so storage failure can't stop the theme.

- [ ] **Step 1: Failing tests.** `first-view.test.ts`: fake Map storage → first true, second false; getter throws → false (no throw); `setItem` throws → false. `weekly-goal.test.ts`: `(60,120)` → `{0.5,0,false}`; `(120,120)` → `{1,0,true}`; `(180,120)` → `{1,0.5,true}`; `(252,120)` → `{1,1,true}`; `(0,30)` → `{0,0,false}`. `course-cover.test.ts`: `preserveAspectRatio="xMinYMid slice"` present when passed, absent by default. `motion.spec.ts` (amara.okonkwo, fresh context): `"continue card cover fills its column"` (1440: in region "Continue where you left off" the first `svg, img` height within 2 px of the region's, same left edge ±1 px; 390×844: width within 2 px of region, `hasNoHorizontalOverflow`); `"rings fill once per device"` (ring value circle `animationName` `"krx-ring-fill"`; wait 500 ms, reload → `<html>` has `data-rings-seen`, `animationName` `"none"`; reduced motion fresh context → `"none"`); `"weekly goal shows minutes against the goal"` (region "Weekly goal" text matches `/^\d+ \/ \d+ min$/`).
- [ ] **Step 2: Run** `pnpm test src/lib src/features/dashboard src/components/art; pnpm exec playwright test e2e/motion.spec.ts --project=desktop` → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** both → PASS; `pnpm test:e2e e2e/theme.spec.ts e2e/journeys/signup.spec.ts` → green.

### Task 14: Player — completion feedback, completion dialog, compact notes empty state

**Files:**
- Modify: `src/features/learning/components/complete-bar.tsx`, `curriculum.tsx`, `completion-dialog.tsx`, `player.tsx`, `side-panel.tsx`, `src/features/learning/queries.ts` (select `cover_seed`; `PlayerData.course.coverSeed: number`), `src/app/(player)/learn/[slug]/[lessonId]/page.tsx` (pass `learnerName`), `src/styles/motion.css`, `e2e/motion.spec.ts`, `e2e/journeys/course-lifecycle.spec.ts`

**Interfaces:**
- `CoursePlayer` prop `learnerName: string`. `CompletionDialog({ open, onOpenChange, courseTitle, learnerName, coverSeed })`. Delete `DrawnBadge` and its effect/rAF (and the `BadgeCourseComplete` import there). Classes `krx-check`, `krx-tick-pop`; keyframe `krx-tick-pop`.

Design:
- Animate only on a change during this mount (the page keys the player by `lessonId`). `CompleteBar`: `const wasDone = useRef(done)`; when `done && !wasDone.current`, status icon is inline `<svg viewBox="0 0 24 24" className="krx-draw krx-check size-5">` with `<circle cx=12 cy=12 r=10 pathLength=1/>` and `<path d="m9 12 2 2 4-4" pathLength=1/>`, `stroke="currentColor"`, `[--krx-draw-duration:150ms]` on both, `--krx-delay:100ms` on the path (~250 ms total). Otherwise the existing `CircleCheck`.
- `Curriculum`: `const initialDone = useRef(doneIds)`; a tick whose id is in `doneIds` but not `initialDone.current` gets `krx-tick-pop` (from `{ opacity: 0; transform: scale(0.6) }`, `250ms var(--ease-out)`); reduced motion `animation: none`. Rail and sheet each capture their own set at mount.
- Completion dialog: `DialogContent className="max-w-xl"`; body `<div data-certificate-preview aria-hidden="true" className="relative aspect-[1123/794] w-full">` with `<CertificateBorder seed={coverSeed} className="absolute inset-0 size-full" />` and a centred text box at `inset-x-[11%] inset-y-[13%]` using `<p>` only: "Certificate of completion" (`text-xs uppercase tracking-widest text-muted`), `learnerName` (`font-display text-xl`), "has completed", `courseTitle` (`text-sm font-semibold line-clamp-2`). Seal: `<svg data-split-x viewBox="0 0 100 100" className="krx-draw size-12">` with the two `KrudexX` polygons as outlines (`pathLength=1`, stroke `var(--accent)` / `var(--text)`, `[--krx-draw-duration:300ms]`, right one `--krx-delay:60ms`) plus filled copies using `krx-fade 200ms var(--ease-out) 300ms both` (~500 ms total). Keep the existing "View your certificate" link and dialog title.
- Notes empty state: in `NotesTab` drop `illustration`, use `className="gap-2 p-4 sm:flex-col sm:items-start sm:p-4"`; remove `EmptyEnrollments` import if unused.
- No other player change: navigation, top bar, shortcuts unchanged.

- [ ] **Step 1: Failing tests.** `motion.spec.ts`: use a learner no other spec signs in as (grep `e2e/`) with an in-progress enrollment in `scripts/seed-data.ts`; find two incomplete article lessons (via helpers/service query). `"completing a lesson draws the check and pulses its tick"` (lesson A, click "Mark complete": status "Lesson complete" contains `svg.krx-check` whose circle `animationName` `"krx-dash"`; curriculum link `aria-current="page"` contains an element with `animationName` `"krx-tick-pop"`); `"lesson navigation runs no animations"` (press `k`, wait for next lesson h1, `expect.poll(() => running document.getAnimations() count).toBe(0)`; press `j` back to A → `CircleCheck`, no `.krx-check`, poll 0); `"reduced motion: completing a lesson is instant"` (lesson B → running count 0); `"notes empty state is compact"` (lesson without notes at 1440: region "Notes and resources" heading "No notes yet", its EmptyState box height ≤ 160 px). `course-lifecycle.spec.ts` after the completion dialog appears: `getByRole("dialog").locator("[data-certificate-preview]")` visible and contains `[data-split-x]`; link "View your certificate" still visible.
- [ ] **Step 2: Run** `pnpm exec playwright test e2e/motion.spec.ts e2e/journeys/course-lifecycle.spec.ts --project=desktop` → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** same → PASS; `pnpm typecheck; pnpm lint` → clean.

### Task 15: Studio and Admin — table density, status chips, drop animation

**Files:**
- Modify: `src/components/ui/badge.tsx`, `src/features/studio/components/status-badge.tsx`, `src/features/admin/components/users-view.tsx`, `src/features/admin/components/applications-view.tsx`, `src/features/studio/components/insights/roster-view.tsx`, `src/features/studio/components/curriculum-builder.tsx`, `src/features/learning/components/hooks.ts`, `src/features/learning/components/player.tsx`
- Create: `src/lib/use-media-query.ts` (move `useMediaQuery` here; update its one importer), `src/components/ui/badge.test.tsx`

**Interfaces:**
- `Badge` prop `dot?: boolean` → leading `<span aria-hidden="true" className="size-1.5 rounded-full bg-current" />`; label text still carries the meaning.
- `useMediaQuery(query: string): boolean` same signature, new home. Consumes `EASE_DRAWER` (Task 9).

Design:
- Status chips: `dot` on studio `StatusBadge`, admin users Active/Suspended badge, roster status badges, decided-application badge. Category/level/role badges no dot.
- Tables: `users-view.tsx` `th` → `"px-4 py-2 text-xs font-medium uppercase tracking-wider"` (matching `roster-view`), body cells `py-3` → `py-2.5`, rows `hover:bg-surface-2`, number cells `tabular-nums`. Same `py-2.5` + row hover in `roster-view`.
- Drag and drop: `const reduce = useMediaQuery("(prefers-reduced-motion: reduce)")`; `<DragOverlay dropAnimation={{ ...defaultDropAnimation, duration: reduce ? 0 : 250, easing: EASE_DRAWER }}>` (import `defaultDropAnimation` from `@dnd-kit/core`); both `useSortable` calls `transition: reduce ? null : { duration: 200, easing: EASE_DRAWER }`.

- [ ] **Step 1: Failing tests.** `badge.test.tsx`: `<Badge dot>Draft</Badge>` has one `aria-hidden="true"` span before the text; `<Badge>Draft</Badge>` none. `motion.spec.ts`: `"admin status chips carry a dot and a label"` (admin on `/admin/users`: a cell with "Active" also contains `[aria-hidden="true"]`); `"user table header is compact"` (column header "User" computed `textTransform` `"uppercase"`).
- [ ] **Step 2: Run** `pnpm test src/components/ui; pnpm exec playwright test e2e/motion.spec.ts --project=desktop` → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** both → PASS; `pnpm exec playwright test e2e/journeys --project=desktop` → green.

### Task 16: Stage 2 verification

- [ ] **Step 1:** `pnpm typecheck; pnpm lint; pnpm test; pnpm check:contrast; pnpm build` → green.
- [ ] **Step 2:** `pnpm test:db` → 553 pass; `pnpm test:e2e` → all pass, audit clean.
- [ ] **Step 3: Animation audit:** `emil:improve-animations` over the stage-2 diff if available (else manual); grep the diff for `transition: all`, `ease-in` (not `ease-in-out`), `scale(0)`, animated `width`/`height`/`top`/`left` — none new; every new keyframe class has a reduced-motion rule.
- [ ] **Step 4: After screenshots:** same set as Task 7 Step 0 into `shots\after\`, plus verify draw-in frames (0/300/900/1300 ms, 1440 dark) and completion dialog frames (0/250/500 ms).
- [ ] **Step 5 (controller):** one line in `AGENTS.md` §1: "Motion: keyframes and `krx-*` classes in `src/styles/motion.css`; JS-side easing constants in `src/lib/motion.ts`".
- [ ] **Step 6 (controller): Stop.** Show the owner before/after pairs; report the owner-overridable rulings (delight timing up to 600 ms; dropped cover morph).
