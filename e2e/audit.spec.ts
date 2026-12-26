import { execSync } from "node:child_process";
import AxeBuilder from "@axe-core/playwright";
import {
  test,
  expect,
  type Browser,
  type BrowserContext,
  type Page,
} from "@playwright/test";
import { login } from "./helpers/login";

// Accessibility + responsive audit: every route x width x colour scheme. Failures are collected into one table.
// Run: pnpm exec playwright test e2e/audit.spec.ts --project=desktop

const WIDTHS = [375, 768, 1440] as const;
const SCHEMES = ["light", "dark"] as const;
const SQL = "sql-for-product-analysts";
const DSA = "dsa-from-scratch-to-advanced";

type Problem = {
  route: string;
  width: number;
  scheme: string;
  problem: string;
};
const problems: Problem[] = [];
let audited = 0;
let expected = 0;

const psql = (q: string) =>
  execSync(`docker exec supabase_db_krudex-lms psql -U postgres -tAc "${q}"`, {
    encoding: "utf8",
  }).trim();

type Data = {
  code: string;
  certId: string;
  courseId: string;
  lesson: Record<"video" | "article" | "quiz" | "assignment", string>;
  dsaId: string;
  exercise: string;
};
const d = { lesson: {} } as Data;

test.beforeAll(() => {
  d.code = psql("select code from certificates limit 1");
  d.certId = psql(
    "select c.id from certificates c join auth.users u on u.id=c.user_id where u.email='amara.okonkwo@example.com' limit 1",
  );
  d.courseId = psql(`select id from courses where slug='${SQL}'`);
  d.dsaId = psql(`select id from courses where slug='${DSA}'`);
  d.exercise = psql("select lesson_id from code_exercises where entry='runningTotal'");
  for (const kind of ["video", "article", "quiz", "assignment"] as const) {
    d.lesson[kind] = psql(
      `select l.id from lessons l join courses c on c.id=l.course_id where c.slug='${SQL}' and l.kind='${kind}' order by l.position limit 1`,
    );
  }
});

type Route = [label: string, path: (x: Data) => string];

const visitor: Route[] = [
  ["/", () => "/"],
  ["/courses", () => "/courses"],
  ["/courses?q=sql", () => "/courses?q=sql"],
  ["/courses/[slug]", () => `/courses/${SQL}`],
  ["/courses/[slug] coding", () => `/courses/${DSA}`],
  ["/teach", () => "/teach"],
  ["/verify", () => "/verify"],
  ["/contact", () => "/contact"],
  ["/privacy", () => "/privacy"],
  ["/terms", () => "/terms"],
  ["/verify/[code]", (x) => `/verify/${x.code}`],
  ["/login", () => "/login"],
  ["/signup", () => "/signup"],
  ["/reset", () => "/reset"],
  ["404", () => "/this-page-does-not-exist"],
];
const learner: Route[] = [
  ["/dashboard", () => "/dashboard"],
  ["/my-learning", () => "/my-learning"],
  ["/my-learning/[slug]", () => `/my-learning/${DSA}`],
  ["/grades", () => "/grades"],
  ["/notes", () => "/notes"],
  ["/saved", () => "/saved"],
  ["/calendar", () => "/calendar"],
  ["/learn code", (x) => `/learn/${DSA}/${x.exercise}`],
  ["/learn questions", (x) => `/learn/${DSA}/${x.exercise}?panel=questions`],
  ["/certificates", () => "/certificates"],
  ["/certificates/[id]", (x) => `/certificates/${x.certId}`],
  ["/notifications", () => "/notifications"],
  ["/settings", () => "/settings"],
  ["/teach/apply", () => "/teach/apply"],
  ["/onboarding", () => "/onboarding"],
  ["/learn video", (x) => `/learn/${SQL}/${x.lesson.video}`],
  ["/learn article", (x) => `/learn/${SQL}/${x.lesson.article}`],
  ["/learn quiz", (x) => `/learn/${SQL}/${x.lesson.quiz}`],
  ["/learn assignment", (x) => `/learn/${SQL}/${x.lesson.assignment}`],
];
const instructor: Route[] = [
  ["/studio", () => "/studio"],
  ["/studio/courses/new", () => "/studio/courses/new"],
  ["/studio curriculum", (x) => `/studio/courses/${x.courseId}/curriculum`],
  ["/studio settings", (x) => `/studio/courses/${x.courseId}/settings`],
  ["/studio students", (x) => `/studio/courses/${x.courseId}/students`],
  ["/studio analytics", (x) => `/studio/courses/${x.courseId}/analytics`],
  [
    "/studio lesson video",
    (x) => `/studio/courses/${x.courseId}/lessons/${x.lesson.video}`,
  ],
  [
    "/studio lesson article",
    (x) => `/studio/courses/${x.courseId}/lessons/${x.lesson.article}`,
  ],
  [
    "/studio lesson quiz",
    (x) => `/studio/courses/${x.courseId}/lessons/${x.lesson.quiz}`,
  ],
  [
    "/studio lesson assignment",
    (x) => `/studio/courses/${x.courseId}/lessons/${x.lesson.assignment}`,
  ],
  ["/studio/grading", () => "/studio/grading"],
];
const admin: Route[] = [
  ["/admin/users", () => "/admin/users"],
  ["/admin/courses", () => "/admin/courses"],
  ["/admin/applications", () => "/admin/applications"],
  ["/admin/messages", () => "/admin/messages"],
  ["/admin/reports", () => "/admin/reports"],
];

async function settle(page: Page) {
  // Capped: Chrome never reports a web worker's script as finished, so a coding lesson never counts as idle.
  await page.waitForLoadState("networkidle", { timeout: 10_000 }).catch(() => {});
  await page.waitForFunction(
    () => !document.querySelector('[aria-busy="true"]'),
    null,
    { timeout: 15_000 },
  );
  // Let finite entrance animations (delayed hero fades, draw-ins) end: axe reads colours mid-fade otherwise.
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        // Scroll-driven (view()) animations never finish on their own, and ambient loops never end.
        .filter((a) => a.timeline === document.timeline && a.effect?.getComputedTiming().iterations !== Infinity)
        // A paused or idle animation never finishes; give up on it after 5 s rather than hang the audit.
        .map((a) => Promise.race([a.finished.catch(() => {}), new Promise((resolve) => setTimeout(resolve, 5000))])),
    ),
  );
  await page.waitForTimeout(250); // let transitions finish before measuring contrast
}

/** In-page: describes what overflows the viewport, or null when nothing does. */
function findOverflow() {
  const root = document.documentElement;
  if (root.scrollWidth <= root.clientWidth + 1) return null;
  const bad: string[] = [];
  for (const el of Array.from(document.body.querySelectorAll("*"))) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.right > root.clientWidth + 1 && bad.length < 3) {
      const cls =
        typeof el.className === "string"
          ? el.className.trim().split(/\s+/).slice(0, 4).join(".")
          : "";
      bad.push(`${el.tagName.toLowerCase()}${cls ? "." + cls : ""}`);
    }
  }
  return `${root.scrollWidth}>${root.clientWidth} ${bad.join(" | ")}`;
}

async function auditRoute(
  browser: Browser,
  ctx: BrowserContext | null,
  label: string,
  url: string,
) {
  const context = ctx ?? (await browser.newContext());
  const page = await context.newPage();
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() !== "error" || /React DevTools/i.test(m.text())) return;
    // Chrome logs the document's own 404 (the not-found route) as a console error; that is not an app problem.
    if (/status of 404/.test(m.text()) && m.location().url === page.url())
      return;
    errors.push(m.text().slice(0, 160));
  });
  page.on("pageerror", (e) =>
    errors.push(`pageerror: ${e.message.slice(0, 160)}`),
  );

  for (const scheme of SCHEMES) {
    for (const width of WIDTHS) {
      const add = (problem: string) =>
        problems.push({ route: label, width, scheme, problem });
      try {
        await page.emulateMedia({ colorScheme: scheme });
        await page.setViewportSize({ width, height: 900 });
        errors.length = 0;
        const resp = await page.goto(url);
        await settle(page);
        if (resp && resp.status() >= 500) add(`HTTP ${resp.status()}`);

        const overflow = await page.evaluate(findOverflow);
        if (overflow) add(`horizontal overflow ${overflow}`);

        const h1 = await page.locator("h1:visible").count();
        if (h1 !== 1) add(`${h1} h1 elements`);

        for (const e of new Set(errors)) add(`console: ${e}`);

        if (width === 1440) {
          const res = await new AxeBuilder({ page })
            .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
            .exclude("nextjs-portal")
            .analyze();
          for (const v of res.violations.filter(
            (x) => x.impact === "serious" || x.impact === "critical",
          )) {
            const targets = v.nodes
              .slice(0, 2)
              .map((n) => n.target.join(" "))
              .join(" ; ");
            add(`axe ${v.id} (${v.impact}, ${v.nodes.length}): ${targets}`);
          }
        }
      } catch (e) {
        add(`audit error: ${(e as Error).message.split("\n")[0]}`);
      }
    }
  }
  audited++;
  await page.close();
  if (!ctx) await context.close();
}

function suite(name: string, email: string | null, routes: Route[]) {
  expected += routes.length;
  test.describe(name, () => {
    test.describe.configure({ mode: "serial" });
    let ctx: BrowserContext | null = null; // one signed-in context per role
    test.beforeAll(async ({ browser }) => {
      test.setTimeout(180_000);
      if (!email) return;
      ctx = await browser.newContext();
      const p = await ctx.newPage();
      await login(p, email);
      await p.close();
    });
    test.afterAll(async () => {
      await ctx?.close();
    });
    for (const [label, path] of routes) {
      test(label, async ({ browser }) => {
        test.setTimeout(300_000);
        await auditRoute(
          browser,
          ctx,
          `${name.split(" ").pop()}: ${label}`,
          path(d),
        );
      });
    }
  });
}

suite("visitor", null, visitor);
suite("learner amara", "amara.okonkwo@example.com", learner);
suite("instructor priya", "priya.raman@example.com", instructor);
suite("instructor elena", "elena.markovic@example.com", [
  ["/studio/questions", () => "/studio/questions"],
  ["/studio announcements", (x) => `/studio/courses/${x.dsaId}/announcements`],
  ["/studio lesson code", (x) => `/studio/courses/${x.dsaId}/lessons/${x.exercise}`],
]);
suite("admin ngozi", "ngozi.adebayo@example.com", admin);
suite("new learner daniel", "daniel.osei@example.com", [
  ["/dashboard (empty)", () => "/dashboard"],
]);
suite("suspended zainab", "zainab.khan@example.com", [
  ["/dashboard (suspended)", () => "/dashboard"],
]);

test("audit summary", () => {
  if (problems.length) {
    const rows = problems.map((p) => [
      p.route,
      String(p.width),
      p.scheme,
      p.problem,
    ]);
    const w = [0, 1, 2].map((i) =>
      Math.max(
        ...rows.map((r) => r[i].length),
        ["route", "width", "scheme"][i].length,
      ),
    );
    const line = (r: string[]) =>
      `${r[0].padEnd(w[0])}  ${r[1].padEnd(w[1])}  ${r[2].padEnd(w[2])}  ${r[3]}`;
    console.log(
      `\nAUDIT FAILURES (${problems.length})\n${line(["route", "width", "scheme", "problem"])}\n${rows.map(line).join("\n")}\n`,
    );
  } else {
    console.log("\nAUDIT CLEAN: no failures\n");
  }
  expect(problems).toEqual([]);
  expect(
    audited,
    "every route audited (a login or setup failure skips routes)",
  ).toBe(expected);
});
