# Krudex UI polish and motion — Implementation Plan (stage 1 detailed, stage 2 outlined)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Stage 1 — shared motion/control foundations, dark-by-default public pages, a cinematic landing hero built from the split X, and new bold course covers. Then stop for the owner to look.

**Architecture:** Everything in stage 1 is CSS + server-rendered SVG: motion is predetermined (entrances, scroll reveals), so CSS keyframes and scroll-driven animations do it without a JS library. Dark-by-default is pure CSS (`:has()` on a marker attribute), so it is correct on first paint and on client navigation. The `motion` library is deferred to stage 2, where springs/exit/layout animation actually need it.

**Tech Stack:** Next.js 16 App Router (`cacheComponents`), React 19, Tailwind CSS 4 tokens, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-11-30-ui-polish-and-motion-design.md`

## Global Constraints

- Tokens live only in `src/styles/tokens.css`; extend, never fork. Tailwind utilities come from `@theme inline` in `src/app/globals.css`.
- UI motion ≤ 300 ms; marketing reveals may be longer. `transform`/`opacity` only (plus `clip-path`). Never `ease-in`, never `scale(0)`, never `transition: all`.
- Curves: `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`, `--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1)`, `--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1)`.
- Every animation ships with a reduced-motion variant: keep short opacity fades, drop movement.
- Hover motion only under `@media (hover: hover) and (pointer: fine)`.
- WCAG AA in light and dark (`pnpm check:contrast`), axe audit clean (`e2e/audit.spec.ts`), no horizontal scroll at 375 px.
- No backend or schema changes. No new dependencies in stage 1.
- Pages stay server components; nothing in stage 1 needs `"use client"`.
- No commits unless the owner asks (standing rule). Work stays on branch `feat/krudex-v1` unless the owner says otherwise.
- Copy: buttons say what happens; no lorem ipsum; no emoji icons; no purple gradients.

## Review Focus

1. **Visitor who picked light** (cookie `krudex-theme=light`) must see light public pages; a visitor with `krudex-theme=system` or no cookie sees dark. → Task 2 tests both.
2. **Signed-in user moving from `/courses` to `/dashboard`** with OS light: dashboard must be light again after client navigation (no stuck dark). → Task 2 test navigates by clicking.
3. **Reduced-motion visitor** sees the hero and every revealed section fully visible (opacity 1, no transform) right after load. → Tasks 4 and 5 tests.
4. **Very long or non-Latin course titles and missing category** on the new covers: no overflow past the art, no crash. → Task 3 tests.
5. **Browsers without scroll-driven animations** (Firefox today): revealed sections must be visible, not stuck at opacity 0. → Task 5 uses `@supports (animation-timeline: view())`; test asserts visibility without scrolling.

---

## Stage 1

### Task 1: Motion tokens, contrast helper, pill buttons with press feedback

**Files:**
- Create: `src/lib/contrast.ts`, `src/lib/contrast.test.ts`
- Modify: `scripts/check-contrast.ts` (import `contrast` from `../src/lib/contrast`), `src/styles/tokens.css`, `src/app/globals.css`, `src/components/ui/button.tsx`

**Interfaces:**
- Produces: `contrast(a: string, b: string): number` in `src/lib/contrast.ts` (hex `#rrggbb` in, WCAG ratio out). Tokens: `--ease-out` (new value), `--ease-in-out`, `--ease-drawer`, `--duration-reveal: 600ms`, `--stagger: 50ms`, `--radius-pill: 999px`, `--text-display: clamp(2.75rem, 1.6rem + 4.2vw, 4.5rem)`. Tailwind: `rounded-pill`, `text-display`, `ease-in-out`, `ease-drawer`. Button size `"lg"` added: `ButtonSize = "sm" | "md" | "lg"`.

- [ ] **Step 1: Write failing test** `src/lib/contrast.test.ts`: `contrast("#000000","#ffffff")` ≈ 21 (±0.01); `contrast("#ffffff","#ffffff")` === 1; argument order does not matter (`contrast("#236899","#ffffff") === contrast("#ffffff","#236899")`).
- [ ] **Step 2: Run** `pnpm test src/lib/contrast.test.ts` → FAIL (module not found).
- [ ] **Step 3: Move** `luminance` + `contrast` out of `scripts/check-contrast.ts` into `src/lib/contrast.ts` (exported `contrast` only); the script imports it and keeps its self-check.
- [ ] **Step 4: Run** `pnpm test src/lib/contrast.test.ts` → PASS; `pnpm check:contrast` → "All token pairs meet WCAG AA."
- [ ] **Step 5: Tokens.** In `:root`: set `--ease-out` to the strong curve, add the tokens listed under Produces. Reduced-motion block: also set `--duration-reveal: 0ms` and `--stagger: 0ms`. In `globals.css` `@theme inline` add `--radius-pill`, `--text-display`, `--ease-in-out`, `--ease-drawer`.
- [ ] **Step 6: Button.** In `button.tsx`: base class `rounded-control` → `rounded-pill`; transition becomes `transition-[color,background-color,border-color,transform] duration-[var(--duration-fast)] ease-out active:scale-[0.97] motion-reduce:active:scale-100`; sizes `sm: "h-9 px-4 text-sm"`, `md: "h-10 px-5 text-sm"`, `lg: "h-12 px-6 text-base"`. `IconButton` keeps its shape (round already or square — leave as is).
- [ ] **Step 7: Verify** `pnpm typecheck; pnpm lint; pnpm test` → all green. `pnpm test:e2e e2e/smoke.spec.ts` → green (selectors are by role/name, sizes do not matter).

### Task 2: Public pages dark by default

**Files:**
- Modify: `src/styles/tokens.css`, `src/components/shell/marketing-shell.tsx`, `src/app/(auth)/layout.tsx`
- Create: `e2e/theme.spec.ts`

**Interfaces:**
- Produces: marker attribute `data-public-dark` on an element rendered by every public page. Any page that renders it gets dark tokens unless `<html data-theme="light">`.

- [ ] **Step 1: Write failing tests** in `e2e/theme.spec.ts` (use `page.emulateMedia({ colorScheme: "light" })` in each; read `getComputedStyle(document.documentElement).getPropertyValue("--bg").trim()`):
  - `"/ is dark for a visitor with no theme cookie"` → `--bg` is `#000000`.
  - `"/ is dark when the cookie says system"` (add cookie `krudex-theme=system` for `localhost`) → `#000000`.
  - `"/ is light when the visitor chose light"` (cookie `krudex-theme=light`) → `#fafafa`.
  - `"/login is dark by default"` → `#000000`.
  - `"the app follows the device again after leaving a public page"`: log in as the learner via `e2e/helpers/login.ts` `login()`, go to `/courses`, assert `#000000`, then click the header link "My learning" (rendered by `src/components/shell/account-actions.tsx`), wait for `/dashboard`, assert `#fafafa`. Skip this one on the Pixel 7 project (`test.skip(isMobile, ...)`) if the link is hidden at phone width.
- [ ] **Step 2: Run** `pnpm test:e2e e2e/theme.spec.ts` → the dark expectations FAIL.
- [ ] **Step 3: CSS.** Extend the existing selector `:root[data-theme="dark"] {` to `:root[data-theme="dark"],\n:root:not([data-theme="light"]):has([data-public-dark]) {` — keep `:root[data-theme="dark"]` as the first text so `scripts/check-contrast.ts`'s `block()` still finds it.
- [ ] **Step 4: Markers.** Add `data-public-dark=""` to the `<header>` in `MarketingShell` and to the outer `<div>` in `src/app/(auth)/layout.tsx`.
- [ ] **Step 5: Run** `pnpm test:e2e e2e/theme.spec.ts` → PASS; `pnpm check:contrast` → PASS.
- [ ] **Step 6: Run** `pnpm test:e2e e2e/audit.spec.ts` → green (public routes now audit in dark under both schemes).

### Task 3: New course cover generator (chevron covers)

**Files:**
- Modify: `src/components/art/course-cover.tsx`, `src/components/art/course-cover.test.ts`, `src/app/dev/art/page.tsx` (only if it passes `glyph`)
- No caller changes: `CourseThumb` and all 9 call sites keep the same props.

**Interfaces:**
- Consumes: `contrast` (Task 1) in tests; `createRandom` from `./random`; `wrapTitle` stays exported unchanged.
- Produces: `CourseCover({ seed, title, categoryName?, variant?, className })` — same as today minus `glyph` (drop it; only `/dev/art` uses it). New export `COVER_PALETTE: readonly { bg: string; chevron: string }[]` and `coverPaletteIndex(categoryName: string | undefined, seed: number): number`.

Design (exact values):
- Background: solid `bg` from `COVER_PALETTE`, fixed hex so covers look the same in light and dark:
  `{ bg: "#0b2a45", chevron: "#4a9ede" }`, `{ bg: "#123d5e", chevron: "#6fb3e6" }`, `{ bg: "#0f3d3a", chevron: "#3fb8a9" }`, `{ bg: "#1f2430", chevron: "#4a9ede" }`, `{ bg: "#3a2414", chevron: "#e8a25b" }`, `{ bg: "#14301d", chevron: "#5bc783" }`.
- Palette choice: `coverPaletteIndex` = stable string hash of the trimmed, lower-cased category name mod palette length, so every course in a category shares a hue; with no category, `seed` mod length.
- Art: the two split-X chevrons (same polygons as `KrudexX` in `src/components/shell/wordmark.tsx`: `6,2 30,2 58,50 30,98 6,98 34,50` and `94,2 70,2 42,50 70,98 94,98 66,50` in a 100-unit box) drawn large on the right half, scaled 3.2–4.4× (seeded), vertically offset (seeded), partly cropped by the edge. Left chevron filled `chevron`, right chevron filled `#ffffff` at opacity 0.14. A second, smaller outline-only pair (stroke `chevron`, opacity 0.35) for depth, seeded position.
- Text: category label top-left, `#ffffff`, 13 units, weight 600, letter-spacing 2, upper-cased (≤ 34 chars, as today). Title bottom-left, `#ffffff`, `var(--font-display)`, size 40, line height 44, `wrapTitle(title, 18, 3)`, left margin 32, bottom margin 32. No panel.
- Keep `SIZES`, the 640-unit drawing space and the `share` variant.

- [ ] **Step 1: Update tests** in `course-cover.test.ts`: keep every existing `wrapTitle` and `CourseCover` test (the category test still expects `DATA`). Add:
  - `"every palette background passes AA with white text"`: for each entry, `contrast(bg, "#ffffff") >= 4.5`.
  - `"courses in the same category share a hue"`: `coverPaletteIndex("Data", 1) === coverPaletteIndex(" data ", 999)`.
  - `"falls back to the seed without a category"`: `coverPaletteIndex(undefined, 7) === 7 % COVER_PALETTE.length` and is within range for seed `-5`.
  - `"long and non-Latin titles stay within three lines"`: render with a 120-char title and a Japanese title; count `<tspan` occurrences ≤ 3.
  - `"does not render a glyph slot"`: markup has no `<circle`.
- [ ] **Step 2: Run** `pnpm test src/components/art/course-cover.test.ts` → new tests FAIL.
- [ ] **Step 3: Rewrite** `course-cover.tsx` to the design above. Delete the five pattern functions and `FAMILIES`. Remove the now-unused colour imports.
- [ ] **Step 4: Run** `pnpm test` → PASS; `pnpm typecheck; pnpm lint` → clean.
- [ ] **Step 5: Look.** Open `/dev/art` and `/courses` in light and dark at 1440 and 390 px; titles readable on the card thumbnails at 390 px (if not, raise title size before moving on).

### Task 4: Landing hero — split X assembles

**Files:**
- Create: `src/components/art/hero-mark.tsx`, `src/styles/motion.css`
- Modify: `src/app/globals.css` (`@import "../styles/motion.css";` after tokens), `src/components/art/index.ts` (export `HeroMark`), `src/app/(marketing)/page.tsx`, `e2e/smoke.spec.ts`

**Interfaces:**
- Produces: `HeroMark({ className }: { className?: string })` — server component, decorative (`aria-hidden`), pure SVG. CSS classes in `motion.css`: `krx-chevron-left`, `krx-chevron-right`, `krx-hero-tagline`, `krx-hero-lines`, `krx-fade-up` (with `--krx-delay` custom property for staggering).

Design:
- SVG: the two chevrons large (≈ 360 px tall at desktop), left one `var(--accent)`, right one `var(--text)`, plus 5–7 thin diagonal light lines behind (`var(--accent)`, opacity 0.15–0.35) that drift slowly (`krx-hero-lines`: translateX 0 → −40px, 18 s, linear, infinite, alternate).
- Entrance: left chevron from `translateX(-28%)` + opacity 0, right from `translateX(28%)` + opacity 0, 900 ms `var(--ease-out)`, right starts 80 ms later; a faint glow (`drop-shadow` on the group, accent, fades in) after they meet. Tagline (`Tagline` from `wordmark.tsx`, placed under the mark) fades up 12 px at 900 ms delay.
- Headline column: h1 uses `text-display`; h1, paragraph, search form and buttons get `krx-fade-up` with delays 0/60/120/180 ms. CTA buttons `size="lg"`.
- Remove `HeroStudy` from the landing page (keep the component; `(auth)/layout.tsx` still uses it).
- Reduced motion (`@media (prefers-reduced-motion: reduce)` in `motion.css`): all `krx-*` entrance animations become a 200 ms opacity fade, no transforms; `krx-hero-lines` does not animate.
- Server-rendered markup is the final state; animations use `animation-fill-mode: both` so no-JS still animates and ends visible.
- 21st.dev Magic: if its tools are available in the executing session, ask it for an "animated split-logo hero" for reference only; the shipped code follows this design with Krudex tokens.

- [ ] **Step 1: Write failing tests** in `e2e/smoke.spec.ts`:
  - extend the landing test: `page.getByRole("link", { name: "Start learning free" })` visible.
  - `"landing hero is fully visible with reduced motion"`: `page.emulateMedia({ reducedMotion: "reduce" })`, goto `/`, wait 400 ms, assert the h1's computed `opacity` is `"1"` and `transform` is `"none"`; assert `page.locator("[data-hero-mark]")` exists and has `aria-hidden="true"`.
- [ ] **Step 2: Run** `pnpm test:e2e e2e/smoke.spec.ts` → hero test FAILS (no `[data-hero-mark]`).
- [ ] **Step 3: Build** `motion.css`, `HeroMark` (root `<svg data-hero-mark aria-hidden="true" ...>`), and the landing hero changes.
- [ ] **Step 4: Run** `pnpm test:e2e e2e/smoke.spec.ts` → PASS; `pnpm build` → succeeds.
- [ ] **Step 5: Check the motion** with the `emil:review-animations` skill on the diff; fix any blocking finding.

### Task 5: Scroll reveals and card hover/press on public pages

**Files:**
- Modify: `src/styles/motion.css`, `src/app/(marketing)/page.tsx`, `src/features/catalog/components/home-sections.tsx`, `src/features/catalog/components/course-card.tsx`, `e2e/smoke.spec.ts`

**Interfaces:**
- Consumes: `krx-fade-up`, `--stagger` (Tasks 1, 4).
- Produces: class `krx-reveal` (scroll-driven reveal) and `krx-lift` (hover lift + press).

Design:
- `krx-reveal`: inside `@supports (animation-timeline: view())` only — fade + rise 16 px, `animation-timeline: view(); animation-range: entry 0% entry 40%`. Outside `@supports`, no rule (content simply visible). Reduced motion: opacity only.
- Grid children (category tiles, popular course cards) get `krx-reveal` with `style={{ "--krx-delay": \`calc(var(--stagger) * ${i})\` }}` for the first 8, none after.
- `krx-lift`: `transition: transform var(--duration-base) var(--ease-out), border-color var(--duration-fast) ease`; under `(hover: hover) and (pointer: fine)` `:hover` → `translateY(-3px)`; `:active` → `scale(0.98)`. Apply to `CourseCard`'s `<article>` and the category tiles. The generated cover inside the card scales 1.03 on card hover (`overflow-hidden` on the cover wrapper).
- Sections "Start with a topic", "Popular right now", "How Krudex works", "Know something worth teaching?" get `krx-reveal` on their heading block.

- [ ] **Step 1: Write failing test** `"landing sections are visible without scrolling animations"` in `e2e/smoke.spec.ts`: goto `/`, `page.getByRole("heading", { name: "How Krudex works" }).scrollIntoViewIfNeeded()`, wait 800 ms, assert its section's computed opacity `"1"`; assert `page.locator(".krx-reveal").count()` > 0.
- [ ] **Step 2: Run** → FAIL (no `.krx-reveal`).
- [ ] **Step 3: Implement** the classes and apply them.
- [ ] **Step 4: Run** `pnpm test:e2e e2e/smoke.spec.ts` → PASS.

### Task 6: Stage 1 verification and stop

- [ ] **Step 1:** `pnpm typecheck; pnpm lint; pnpm test; pnpm check:contrast; pnpm build` → all green.
- [ ] **Step 2:** `pnpm test:db` → 553 pass (no DB changes expected; proves nothing regressed). `pnpm test:e2e` → all pass, audit clean.
- [ ] **Step 3:** Screenshots of `/`, `/courses`, `/courses/sql-for-product-analysts`, `/login`, `/dashboard` (learner) at 390 and 1440 px, light and dark scheme, saved to the session scratchpad; record the hero entrance at 1440 dark as a short sequence of frames (0, 300, 600, 1000 ms).
- [ ] **Step 4:** `emil:review-animations` over the whole stage-1 diff; fix blocking findings.
- [ ] **Step 5: Stop.** Show the owner the screenshots and open `/` in the browser pane. Do not start stage 2 until the owner approves the look.

---

## Stage 2 (outline — detailed plan written after the owner approves stage 1)

1. **Landing content:** category strip with real counts + cover previews (replaces "1 course" tiles); "How Krudex works" as three illustrated steps; certificate showcase with sample learner (`CertificateBorder`, tilt-in on reveal); closing CTA band.
2. **Catalog and course page:** filter bar polish, cover morph from card to course page (View Transitions API — check `node_modules/next/dist/docs` for Next 16 support first), count-up on learner/lesson numbers, card tilt toward cursor (≤ 4°, fine pointers; small client island, `motion` added here if needed).
3. **Auth pages:** split layout, brand panel with `HeroMark` + tagline replacing `HeroStudy`.
4. **Verify page:** certificate border draw-in, then "Verified" stamp.
5. **Dashboard:** Continue card layout fix; weekly-goal overflow ("252 / 120 min", second-lap fill, one-time shimmer remembered in localStorage); progress rings fill once on first view.
6. **Player:** lesson-complete check morph + ring fill + sidebar tick pulse; completion dialog upgraded with split-X draw and certificate preview; compact notes empty state; no motion on J/K/Prev/Next.
7. **Studio and admin:** spacing, table density, status chips; dnd-kit drop animation with `--ease-drawer`.
8. **Shared primitives:** menus/popovers scale 0.96 from trigger origin, dialogs centred scale + fade, exit faster than enter; toasts slide from bottom and exit the same way; list stagger on first paint (max 8); skeleton shimmer.
9. **Final:** `emil:improve-animations` audit, full test suite, before/after screenshots.
