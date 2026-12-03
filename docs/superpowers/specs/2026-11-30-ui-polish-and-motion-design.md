# Krudex UI polish and motion — design

Date: 2026-11-30. Status: draft for approval.

## Intent

Make Krudex look and feel finished. Today the base is clean and on-brand (krudex.in palette, Outfit + Plus Jakarta Sans, split-X wordmark) but flat: almost nothing moves, course covers look like placeholders, and the landing page loses energy after the hero. The owner wants it to "look its best in all aspects", with good motion and animation.

**Direction chosen by the owner: "B outside, A inside".**

- **Outside (B, cinematic):** public pages — landing `/`, catalog `/courses`, course page `/courses/[slug]`, teach `/teach`, verify `/verify/[code]`, auth pages. These sell the product and should feel like the Krudex logo-reveal video.
- **Inside (A, refined and calm):** the learner app (dashboard, player, certificates, notifications, settings, onboarding), Studio and Admin. Same layouts, better finish, motion that is fast and small, because people concentrate here.

## Goals

1. Brand-forward public pages: animated hero built from the split X, scroll reveals, bold course covers, a dark look that matches the reveal video.
2. Every screen polished: type scale, button and control sizing, spacing rhythm, card hover, empty and loading states.
3. A shared motion system (tokens + a few primitives) used consistently, following Emil Kowalski's rules: strong ease-out curves, UI motion under 300 ms, transform/opacity only, no motion on 100+/day actions, reduced-motion variants shipped with every animation.
4. A few "earned" delight moments at rare events: lesson complete, course complete, certificate reveal, weekly goal passed.

## Non-goals

- No layout restructure of the inside app (player, studio, admin keep their structure).
- No new features, data, or backend changes. No schema migrations.
- No gamification (XP, levels, confetti storms) — direction C was rejected.
- No rebrand: palette, fonts and wordmark stay.

## Anti-goals (would be a failure even if it "works")

- Motion that slows down frequent actions (navigating lessons, typing notes, keyboard shortcuts, grading).
- Losing WCAG AA contrast, keyboard use, visible focus, or the clean axe audit.
- Breaking the 59 Playwright tests, 257 unit tests or 553 pgTAP tests.
- Generic "AI landing page" look: purple gradients, glassmorphism everywhere, emoji icons, everything centred.
- Heavy JS on public pages that hurts first load (hero must render without JS and animate on top).

## Constraints

- Next.js 16 App Router with `cacheComponents`; pages are server components. Motion runs in small client islands only.
- Tokens are defined once in `src/styles/tokens.css`; new motion values extend that file (no parallel system).
- Reduced motion: keep fades that aid understanding, drop movement.
- Light and dark both AA (`pnpm check:contrast`), phone width with no horizontal scroll.
- One new dependency allowed: `motion` (motion.dev) for springs, layout and exit animations. Everything else in CSS (`@starting-style`, transitions, scroll-driven animations where supported, View Transitions API).

## Approaches considered

| | What | Trade-off | Picked |
|---|---|---|---|
| A | Refined and calm everywhere | Lowest risk, but public pages stay forgettable | Inside only |
| B | Cinematic everywhere | Strong brand, but motion in the player/studio slows real work | Outside only |
| C | Game-like (XP, streak flames, confetti) | Motivating but busy, off-brand | Rejected |

**Picked: B outside, A inside** (owner's choice).

## Design

### 1. Foundations (tokens and primitives) — applies everywhere

- **Motion tokens** in `tokens.css`: replace `--ease-out` with the strong curve `cubic-bezier(0.23, 1, 0.32, 1)`; add `--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1)` and `--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1)`; keep `--duration-fast/base/slow`; add `--duration-reveal` (≈600 ms, marketing only) and `--stagger` (≈50 ms). Reduced motion: durations for movement go to 0, opacity fades stay short.
- **Type scale:** add a display size for the public hero (≈64–72 px desktop, fluid with `clamp()`), tighten heading tracking; body unchanged.
- **Controls:** buttons get a taller default (40 px, `sm` 36 px), 14–15 px text, pill radius (`--radius-pill`) for primary/secondary buttons on public pages and the app; inputs match the 40 px height.
- **Press feedback:** buttons and clickable cards scale to ~0.97 on press (CSS `:active`, 100–160 ms), hover lift on cards only behind `(hover: hover) and (pointer: fine)`.
- **Popovers, menus, dialogs:** enter from scale 0.96 + opacity, origin at the trigger (dialogs stay centred), exit faster than enter.
- **Lists and grids:** first paint staggers in (30–80 ms per item, max ~8 items animate; the rest appear with the last).
- **Page transitions:** cross-fade between routes using the View Transitions API where supported; course card cover morphs into the course page cover (shared `view-transition-name`). Falls back to no transition.
- **Skeletons:** keep the layout-matching skeletons; add a subtle shimmer (linear, constant).

### 2. Outside — public pages (cinematic)

- **Hero (landing):** large display headline; behind/next to it the split X assembles (blue chevron from the left, light chevron from the right, meeting in the middle) with the tagline BUILD • SOLVE • SCALE revealing after; slow drifting blue light lines in the background (CSS, paused under reduced motion). Server-rendered final state; animation layered on in a client island. The existing staircase illustration either moves into the "How it works" section or is retired (builder's call, see below).
- **Course covers (new generator):** replace the stripe/wave patterns with bold generated covers built from the chevron motif: per-category hue drawn from the blue family plus a small set of supporting hues that pass contrast with white title text, large readable title, category label. Same art used in cards, course page, dashboard, studio, OG image. Deterministic from the course id (as today).
- **Sections reveal on scroll:** fade + 12–16 px rise, once, with stagger inside grids. Numbers (learners, courses, lessons) count up once when visible.
- **Course cards (public):** subtle tilt toward the cursor (≤4°) and cover zoom on hover, fine pointers only.
- **Landing content:** replace the thin "1 course" topic tiles with a category strip that shows real counts and a cover preview; rebuild "How Krudex works" as three illustrated steps with motion; add a certificate showcase section (a real certificate face that tilts in) and a closing call-to-action band in the dark look.
- **Dark look as the showcase:** public pages use the existing dark tokens beautifully (black, blue glow accents); light mode gets the same structure with lighter treatment.
- **Auth pages:** split layout with the brand panel (animated X, tagline) on one side, form on the other.
- **Verify page:** certificate reveals with a short draw-in of its border, then a "Verified" stamp.

### 3. Inside — app, studio, admin (refined, calm)

- **Dashboard:** fix the "Continue" card (cover fills its column, no dead space); weekly goal shows overflow past 100% (e.g. "252 / 120 min" with a second-lap fill and a short shimmer the first time it is passed); progress rings animate from 0 on first view only; badges earned glow subtly, locked badges stay quiet.
- **Player:** no motion on lesson navigation (J/K, Prev/Next) beyond an instant swap; lesson complete = check morph + ring fill + sidebar tick pulse (feedback, ~250 ms); course complete keeps the completion dialog, upgraded with the split-X draw and certificate preview (rare, delight budget). Notes empty state made compact.
- **Studio and Admin:** polish only — spacing, table density, status chips, press feedback, menu/dialog motion from the foundations. Drag-and-drop reorder in the curriculum gets a spring settle (gesture, interruptible).
- **Toasts:** enter from bottom with spring-like transition, exit the same way, swipe to dismiss stays.

### 4. Tools and how they are used

- **ui-ux-pro-max** (installed plugin): layout, type and component decisions; checks the design system stays consistent.
- **Emil Kowalski skills** (installed plugin `emil`): `animate` to build each animation, `review-animations` to check them, `improve-animations` for the final audit.
- **21st.dev Magic MCP** (installed, owner's key): used only to generate starting points for the landing hero and certificate showcase; output is rewritten to use Krudex tokens and components before it lands.
- **Magic UI MCP** (installed): optional reference for effects (e.g. number ticker, border beam); same rule — adapted to tokens.

## Decided by the owner

- Direction: B outside, A inside.
- Public pages (the `(marketing)` and `(auth)` route groups) open in the dark look by default. A visitor who explicitly picked light in the theme switcher (the `krudex-theme` cookie) gets light. Inside the app the theme keeps following the person's setting or their device. Design and contrast/screenshot work is dark-first on public pages, with light as the port.
- 21st.dev Magic is used (key provided; stored only in the local Claude config, never in the repo).

## Calls made by Claude (owner may override)

- Add the `motion` library; everything else in CSS.
- Pill-shaped buttons and 40 px controls everywhere.
- New cover generator replaces the current one everywhere it is shown in the app (cards, course page, dashboard, studio). An instructor's uploaded cover still wins. The site-wide OG image stays as it is; no per-course OG image (that would be a new feature).
- No site-wide stats band (no public learner total exists, and demo-sized numbers look weak). Count-up is used only on numbers already shown (course page learner and lesson counts).
- The certificate showcase uses the real certificate design with sample data (a fictional learner), never a real learner's certificate.
- "First time" for the weekly-goal shimmer and ring fill is remembered per device (localStorage); losing it just replays the animation.
- Curriculum drag-to-reorder settles through dnd-kit's drop animation with the shared curve.
- Build in two stages with a stop: stage 1 = foundations + landing hero + new covers, shown to the owner for a look; stage 2 = everything else, only after the owner is happy with stage 1.

## Left to the builder

- Exact hero composition and whether the staircase illustration is kept elsewhere.
- Exact supporting hues for covers (must pass AA with their text).
- Which sections of the landing page get reveals beyond those listed.

## Verification

- `pnpm typecheck`, `pnpm lint`, `pnpm build`, `pnpm test`, `pnpm test:db`, `pnpm test:e2e` (axe audit included), `pnpm check:contrast` all green.
- Screenshots of every public page and key inside screens at 390 / 1440 px, light and dark, before and after.
- Reduced-motion pass: every animation has its gentler variant.
- `review-animations` pass over the final diff.
