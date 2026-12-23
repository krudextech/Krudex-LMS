import { dsaCourse } from "./courses/dsa";
import { systemDesignCourse } from "./courses/system-design";

export type Role = "learner" | "instructor" | "admin";
export type Level = "beginner" | "intermediate" | "advanced";
export type CourseStatus = "draft" | "in_review" | "published" | "archived";

export type SeedUser = {
  key: string;            // stable id used for references, e.g. "priya"
  email: string;          // use the reserved domain example.com, e.g. priya.raman@example.com
  fullName: string;
  role: Role;
  bio?: string;
  interests?: string[];   // category slugs
  weeklyGoalMin?: 30 | 60 | 120 | 180;
  onboarded?: boolean;    // default true
  suspended?: boolean;
};

export type SeedCategory = { slug: string; name: string; glyph: string; position: number }; // glyph = a lucide-react icon name in kebab-case, e.g. "database"

export type SeedQuestion = {
  prompt: string;
  kind: "single" | "multi" | "true_false";
  options: { id: string; text: string }[]; // ids "a","b","c"...; true_false uses exactly [{id:"true",text:"True"},{id:"false",text:"False"}]
  correct: string[];                       // option ids; exactly 1 for single/true_false, ≥2 for multi
  explanation: string;
};

export type SeedLesson = {
  key: string;            // unique across ALL courses, e.g. "sql-joins-quiz"
  title: string;
  kind: "video" | "article" | "quiz" | "assignment" | "code";
  durationSec: number;    // realistic: video 240–900, article 300–1200 (reading time), quiz 300–600, assignment 1800–3600
  isPreview?: boolean;
  bodyMd?: string;        // article: 300–700 words of real teaching Markdown (headings, lists, a code block where relevant); assignment: the brief (what to make, how it will be graded, 150–300 words); video: 2–4 sentence summary shown under the player
  videoUrl?: string;      // external https video (YouTube/Vimeo page or direct file)
  videoFile?: string;     // file name in scripts/sample-media/, uploaded to Storage by the seed
  passScore?: number;     // quiz only
  maxAttempts?: number;   // quiz only; 0 = unlimited
  questions?: SeedQuestion[]; // quiz only, 5–8 questions
  code?: SeedCode;        // code only
  dueAfterDays?: number;  // suggested due date, counted from enrollment
};

export type SeedCode = {
  entry: string;          // function name the tests call, the same in both languages
  argTypes: ("json" | "list" | "tree")[];
  returnType: "json" | "list" | "tree";
  compare: "exact" | "unordered" | "unordered_deep";
  starter: { javascript: string; python: string };
  solution: { javascript: string; python: string };
  tests: { args: unknown[]; expected: unknown }[]; // the first three are shown to the learner as examples
  hints: string[];
  difficulty?: "Easy" | "Medium" | "Hard";
  videoLesson?: string;   // key of the lesson whose animation is shown next to the editor
};

export type SeedModule = { title: string; lessons: SeedLesson[] };

export type SeedCourse = {
  key: string; slug: string; title: string; subtitle: string;
  summary: string;        // 2–3 short paragraphs, plain text with \n\n between paragraphs
  outcomes: string[];     // 4–6 concrete "you will be able to…" outcomes, without that prefix
  level: Level; category: string; instructor: string; // category slug, instructor user key
  status: CourseStatus; reviewNote?: string;          // reviewNote for the archived course and for any returned course
  modules: SeedModule[];
};

export type SeedEnrollment = { user: string; course: string; completedLessons: number | "all"; lastPositionSec?: number }; // completes the first N lessons in curriculum order
export type SeedSubmission = { user: string; lesson: string; bodyText: string; grade?: number; feedback?: string };
export type SeedNote = { user: string; lesson: string; body: string; positionSec?: number };
export type SeedReview = { user: string; course: string; rating: number; body: string };
export type SeedThread = { user: string; lesson: string; title: string; body: string; resolved?: boolean; replies: { user: string; body: string }[] };
export type SeedAnnouncement = { course: string; title: string; body: string };
export type SeedApplication = { user: string; headline: string; expertise: string; sampleUrl?: string };

// Demo lesson videos generated locally by scripts/make-sample-videos.mjs (files in scripts/sample-media/).
const V = {
  bunny: "sample-1.mp4",
  dream: "sample-2.mp4",
  sintel: "sample-3.mp4",
  steel: "sample-4.mp4",
};

export const users: SeedUser[] = [
  {
    key: "ngozi",
    email: "ngozi.adebayo@example.com",
    fullName: "Ngozi Adebayo",
    role: "admin",
    bio: "Runs the Krudex editorial desk. Reviews new courses for accuracy and accessibility, and decides instructor applications. Previously community lead for an open-source teaching project.",
    interests: ["writing", "product"],
    weeklyGoalMin: 60,
  },
  {
    key: "priya",
    email: "priya.raman@example.com",
    fullName: "Priya Raman",
    role: "instructor",
    bio: "Senior data analyst with nine years in subscription and marketplace products. I have written and reviewed several hundred production queries and run experiments on everything from checkout copy to pricing. I teach SQL and experimentation the way I wish I had been taught: with messy data and a real question to answer.",
    interests: ["data", "product"],
    weeklyGoalMin: 120,
  },
  {
    key: "mateo",
    email: "mateo.ferreira@example.com",
    fullName: "Mateo Ferreira",
    role: "instructor",
    bio: "Product and interaction designer based in Lisbon. Twelve years designing forms, dashboards and onboarding flows, the last five leading accessibility reviews for a mid-sized SaaS company. I care about interfaces that work for the person using a keyboard, a screen reader or a cracked phone in bright sunlight.",
    interests: ["design", "business"],
    weeklyGoalMin: 60,
  },
  {
    key: "elena",
    email: "elena.markovic@example.com",
    fullName: "Elena Marković",
    role: "instructor",
    bio: "Staff software engineer who has spent a decade on large TypeScript codebases and the internal developer platform that supports them. Maintains the documentation used by about 300 engineers, which taught me that most outages are partly a writing problem. I mentor new engineers and review a lot of pull requests.",
    interests: ["web-development", "writing"],
    weeklyGoalMin: 120,
  },
  {
    key: "amara",
    email: "amara.okonkwo@example.com",
    fullName: "Amara Okonkwo",
    role: "learner",
    bio: "Operations analyst at a logistics company in Lagos, moving from spreadsheets to SQL.",
    interests: ["data", "product"],
    weeklyGoalMin: 120,
  },
  {
    key: "kenji",
    email: "kenji.watanabe@example.com",
    fullName: "Kenji Watanabe",
    role: "learner",
    bio: "Front-end developer in Osaka. Learning data skills to read our product dashboards properly.",
    interests: ["web-development", "data"],
    weeklyGoalMin: 60,
  },
  {
    key: "sofia",
    email: "sofia.hernandez@example.com",
    fullName: "Sofía Hernández",
    role: "learner",
    interests: ["design", "web-development"],
    weeklyGoalMin: 60,
  },
  {
    key: "arjun",
    email: "arjun.mehta@example.com",
    fullName: "Arjun Mehta",
    role: "learner",
    bio: "Associate product manager in Bengaluru. Wants to stop nodding along in experiment reviews.",
    interests: ["data", "product", "web-development"],
    weeklyGoalMin: 180,
  },
  {
    key: "fatima",
    email: "fatima.alsayed@example.com",
    fullName: "Fatima Al-Sayed",
    role: "learner",
    bio: "UX designer in Amman working on public-sector forms.",
    interests: ["design", "writing"],
    weeklyGoalMin: 60,
  },
  {
    key: "lars",
    email: "lars.eriksson@example.com",
    fullName: "Lars Eriksson",
    role: "learner",
    interests: ["web-development", "writing"],
    weeklyGoalMin: 120,
  },
  {
    key: "chiara",
    email: "chiara.bellini@example.com",
    fullName: "Chiara Bellini",
    role: "learner",
    bio: "Documentation lead at a fintech in Milan. Interested in teaching what I have learned about content design.",
    interests: ["writing", "design"],
    weeklyGoalMin: 60,
  },
  {
    key: "tendai",
    email: "tendai.moyo@example.com",
    fullName: "Tendai Moyo",
    role: "learner",
    interests: ["writing", "business"],
    weeklyGoalMin: 30,
  },
  {
    key: "minh",
    email: "minh.tran@example.com",
    fullName: "Minh Anh Tran",
    role: "learner",
    bio: "Computer science student in Ho Chi Minh City.",
    interests: ["web-development"],
    weeklyGoalMin: 120,
  },
  {
    key: "zainab",
    email: "zainab.khan@example.com",
    fullName: "Zainab Khan",
    role: "learner",
    interests: ["data", "business"],
    weeklyGoalMin: 30,
    suspended: true,
  },
  {
    key: "alexandra",
    email: "alexandra.vanderwesthuizen@example.com",
    fullName: "Alexandra Wilhelmina van der Westhuizen-Smit",
    role: "learner",
    bio: "Self-taught developer from Cape Town, building a booking tool for local tour guides.",
    interests: ["web-development", "product"],
    weeklyGoalMin: 60,
  },
  {
    key: "daniel",
    email: "daniel.osei@example.com",
    fullName: "Daniel Osei",
    role: "learner",
    onboarded: false,
  },
];

export const categories: SeedCategory[] = [
  { slug: "data", name: "Data", glyph: "database", position: 1 },
  { slug: "design", name: "Design", glyph: "palette", position: 2 },
  { slug: "web-development", name: "Web Development", glyph: "code", position: 3 },
  { slug: "product", name: "Product", glyph: "layout-dashboard", position: 4 },
  { slug: "writing", name: "Writing", glyph: "pen-line", position: 5 },
  { slug: "business", name: "Business", glyph: "briefcase", position: 6 },
  { slug: "computer-science", name: "Computer Science", glyph: "binary", position: 7 },
];

// ---------------------------------------------------------------- course: SQL for Product Analysts
const sqlCourse: SeedCourse = {
  key: "sql",
  slug: "sql-for-product-analysts",
  title: "SQL for Product Analysts",
  subtitle: "Answer real product questions with joins, aggregates, weekly active users and funnels.",
  summary: `Most product questions, such as did the new onboarding help, or who stopped using us, are answered by a query long before they are answered by a model. This course teaches the SQL a product analyst uses every week, from filtering an events table to building weekly active users, funnels and retention cohorts.

Every lesson works on one small, realistic schema for a note-taking app: users, events and invoices. You will learn to think about the grain of a table, choose the right join, avoid the double-counting mistakes that quietly ruin dashboards, and structure long queries so a teammate can review them.

Examples use PostgreSQL syntax. The ideas carry over to BigQuery, Snowflake and other warehouses with small changes to date functions.`,
  outcomes: [
    "Read an unfamiliar table and state its grain, keys and likely pitfalls",
    "Choose between INNER JOIN and LEFT JOIN and predict what each does to row counts",
    "Count people rather than events with COUNT(DISTINCT) and spot join fan-out before it reaches a dashboard",
    "Build weekly active user, funnel and retention queries with date truncation and CTEs",
    "Write queries a reviewer can follow, using named CTEs and consistent structure",
    "Answer a product question end to end and explain the result and its caveats to a manager",
  ],
  level: "beginner",
  category: "data",
  instructor: "priya",
  status: "published",
  modules: [
    {
      title: "Thinking in tables",
      lessons: [
        {
          key: "sql-welcome",
          title: "Welcome: the questions product teams ask",
          kind: "video",
          durationSec: 420,
          isPreview: true,
          videoFile: V.bunny,
          bodyMd:
            "Meet the sample note-taking app and the three tables you will query throughout the course. Priya walks through five real questions from a product team and shows which ones SQL can answer in a few lines. You will also load the sample dataset into a local PostgreSQL database so you can follow along.",
        },
        {
          key: "sql-tables-article",
          title: "Rows, keys and the shape of product data",
          kind: "article",
          durationSec: 360,
          isPreview: true,
          bodyMd: `Before you write any SQL, answer one question about the table in front of you: **what does one row represent?** That is the table's *grain*. Nearly every counting mistake in analytics starts with guessing the grain wrong.

## The three tables we will use

| Table | One row is... | Key columns |
|---|---|---|
| \`users\` | one person who signed up | \`id\`, \`signed_up_at\`, \`plan\`, \`country\` |
| \`events\` | one thing a user did, such as opening the app or creating a note | \`id\`, \`user_id\`, \`name\`, \`occurred_at\` |
| \`invoices\` | one payment | \`id\`, \`user_id\`, \`amount_cents\`, \`paid_at\` |

A **primary key** (\`id\` here) identifies a row: it is unique and never NULL. A **foreign key** (\`user_id\` in \`events\`) points at the primary key of another table. That link is what lets you join tables later.

Notice the relationships. One user has many events and many invoices, so \`events\` and \`invoices\` are the "many" side of a one-to-many relationship with \`users\`. The row count of \`events\` is therefore far larger than the number of users, and counting rows in \`events\` never tells you how many *people* did something.

## Your first query

\`\`\`sql
SELECT id, signed_up_at, plan
FROM users
WHERE country = 'DE'
  AND signed_up_at >= '2026-01-01'
ORDER BY signed_up_at DESC
LIMIT 20;
\`\`\`

Read it in the order the database logically evaluates it: \`FROM\` picks the table, \`WHERE\` filters rows, \`SELECT\` picks columns, \`ORDER BY\` sorts, and \`LIMIT\` trims the result. \`ORDER BY\` sorts ascending unless you write \`DESC\`.

## NULL is not a value

\`NULL\` means "unknown or missing". A comparison such as \`=\` or \`<>\` against \`NULL\` yields unknown, and \`WHERE\` keeps only rows where the condition is true:

\`\`\`sql
-- Returns no rows, even if some users have no plan set
SELECT * FROM users WHERE plan = NULL;

-- Correct
SELECT * FROM users WHERE plan IS NULL;
\`\`\`

## A habit worth building

Before you run any new query, finish this sentence out loud: "one row of this result is one ___". If you cannot finish it, the query is not ready. You will use this habit in every lesson that follows, because joins and aggregates change the grain, and you want to be the person who notices.`,
        },
        {
          key: "sql-select-filter",
          title: "SELECT, WHERE and ORDER BY on an events table",
          kind: "video",
          durationSec: 540,
          videoFile: V.dream,
          bodyMd:
            "A guided session in the sandbox: list recent signups, filter events by name and date, and sort the result. Priya shows how to read a result set critically, spotting NULLs, duplicates and surprising date ranges before you trust a number. Pause after each query and predict the row count first.",
        },
        {
          key: "sql-basics-quiz",
          title: "Quiz: tables, keys and filtering",
          kind: "quiz",
          durationSec: 360,
          passScore: 70,
          maxAttempts: 0,
          questions: [
            {
              prompt: "Which clause filters individual rows before any grouping happens?",
              kind: "single",
              options: [
                { id: "a", text: "WHERE" },
                { id: "b", text: "HAVING" },
                { id: "c", text: "ORDER BY" },
                { id: "d", text: "LIMIT" },
              ],
              correct: ["a"],
              explanation:
                "WHERE runs before GROUP BY and sees individual rows. HAVING runs after grouping and filters groups using aggregates. ORDER BY and LIMIT only shape the final output.",
            },
            {
              prompt: "What does SELECT * FROM users WHERE plan = NULL return?",
              kind: "single",
              options: [
                { id: "a", text: "Every user whose plan is not set" },
                { id: "b", text: "No rows at all" },
                { id: "c", text: "An error, because NULL is not allowed in WHERE" },
                { id: "d", text: "Every user whose plan is an empty string" },
              ],
              correct: ["b"],
              explanation:
                "Comparing anything to NULL with = gives unknown, not true, so no row passes the filter. Use plan IS NULL to find missing values.",
            },
            {
              prompt: "A primary key column may contain NULL values.",
              kind: "true_false",
              options: [
                { id: "true", text: "True" },
                { id: "false", text: "False" },
              ],
              correct: ["false"],
              explanation:
                "A primary key must uniquely identify each row, so it can never be NULL and can never repeat.",
            },
            {
              prompt: "Which statements about a primary key are correct? Select all that apply.",
              kind: "multi",
              options: [
                { id: "a", text: "Each value identifies exactly one row" },
                { id: "b", text: "It cannot be NULL" },
                { id: "c", text: "It must be an integer" },
                { id: "d", text: "Another table must reference it" },
              ],
              correct: ["a", "b"],
              explanation:
                "A primary key is unique and non-NULL. It can be a UUID or text, and no other table is required to reference it, although foreign keys usually do.",
            },
            {
              prompt: "The events table has one row for each action a user takes. What is the grain of that table?",
              kind: "single",
              options: [
                { id: "a", text: "One row per user" },
                { id: "b", text: "One row per action taken by a user" },
                { id: "c", text: "One row per day" },
                { id: "d", text: "One row per event name" },
              ],
              correct: ["b"],
              explanation:
                "The grain is what a single row represents. Because a user can act many times, counting rows in events counts actions, not people.",
            },
            {
              prompt: "In which direction does ORDER BY sort when you do not specify one?",
              kind: "single",
              options: [
                { id: "a", text: "Descending" },
                { id: "b", text: "Ascending" },
                { id: "c", text: "Random order" },
                { id: "d", text: "By primary key" },
              ],
              correct: ["b"],
              explanation:
                "The default is ASC. Without any ORDER BY, row order is not guaranteed at all, so never rely on it.",
            },
          ],
        },
      ],
    },
    {
      title: "Joining tables",
      lessons: [
        {
          key: "sql-joins-article",
          title: "INNER JOIN vs LEFT JOIN",
          kind: "article",
          durationSec: 420,
          bodyMd: `A join combines rows from two tables where a condition matches. The only real decision is what happens to rows that find no match.

## INNER JOIN: only the matches

\`\`\`sql
SELECT u.id, i.amount_cents
FROM users u
INNER JOIN invoices i ON i.user_id = u.id;
\`\`\`

Users with no invoices are **dropped**. A user with three invoices appears **three times**. Use an inner join when you only care about rows that exist on both sides, for example "revenue by country for paying users".

## LEFT JOIN: keep everything on the left

\`\`\`sql
SELECT u.id, i.amount_cents
FROM users u
LEFT JOIN invoices i ON i.user_id = u.id;
\`\`\`

Every user appears at least once. When a user has no invoice, the columns from \`i\` are \`NULL\`. That makes LEFT JOIN the tool for "who never did X?":

\`\`\`sql
SELECT u.id, u.email
FROM users u
LEFT JOIN invoices i ON i.user_id = u.id
WHERE i.id IS NULL;
\`\`\`

This pattern is called an *anti-join*. Filtering on a column that can only be NULL when there was no match (the right table's primary key is the safest choice) isolates the unmatched rows.

A \`RIGHT JOIN\` is just a LEFT JOIN with the tables swapped, so most teams never use it. A \`FULL JOIN\` keeps unmatched rows from both sides.

## The ON versus WHERE trap

Suppose you want every user and, where one exists, their 2026 invoices:

\`\`\`sql
-- Wrong: silently becomes an INNER JOIN
SELECT u.id, i.amount_cents
FROM users u
LEFT JOIN invoices i ON i.user_id = u.id
WHERE i.paid_at >= '2026-01-01';

-- Right: the filter lives in the ON clause
SELECT u.id, i.amount_cents
FROM users u
LEFT JOIN invoices i
  ON i.user_id = u.id
 AND i.paid_at >= '2026-01-01';
\`\`\`

In the first query, unmatched users have \`i.paid_at = NULL\`. The comparison is not true, so \`WHERE\` removes them and the promise to keep every user is broken. Conditions on the right-hand table belong in \`ON\`.

## Row counts: a sanity check

| Join | Rows returned |
|---|---|
| INNER | matched pairs only |
| LEFT | every left row, repeated once per match, or once with NULLs |

After any join, compare \`COUNT(*)\` with the row count you expected. The fan-out lesson shows what to do when they disagree.`,
        },
        {
          key: "sql-joins-video",
          title: "Joins in practice: paying vs non-paying users",
          kind: "video",
          durationSec: 600,
          videoFile: V.sintel,
          bodyMd:
            "Priya runs the INNER and LEFT versions of the same query side by side on the sample data and compares row counts. You will see how the anti-join finds users who never paid, and why moving a filter from WHERE to ON changes the answer.",
        },
        {
          key: "sql-fanout",
          title: "Join fan-out: why your counts doubled",
          kind: "video",
          durationSec: 480,
          videoFile: V.steel,
          bodyMd:
            "A dashboard reports revenue twice as high as finance does. Priya reproduces the bug: a one-to-many join repeats a parent row once per child, and SUM adds it up each time. You will learn three fixes: aggregate before joining, count distinct keys, or join to a table that is already at the right grain.",
        },
        {
          key: "sql-joins-quiz",
          title: "Quiz: joins and row counts",
          kind: "quiz",
          durationSec: 480,
          passScore: 80,
          maxAttempts: 3,
          questions: [
            {
              prompt:
                "You run users u LEFT JOIN invoices i ON i.user_id = u.id. What do the invoice columns contain for a user with no invoices?",
              kind: "single",
              options: [
                { id: "a", text: "The user is removed from the result" },
                { id: "b", text: "NULL in every invoice column" },
                { id: "c", text: "Zero in every invoice column" },
                { id: "d", text: "An error is raised" },
              ],
              correct: ["b"],
              explanation:
                "A LEFT JOIN keeps every row from the left table. Where no right-hand row matches, the right-hand columns are filled with NULL, not zero.",
            },
            {
              prompt: "Which query returns the users who have never paid an invoice?",
              kind: "single",
              options: [
                { id: "a", text: "users INNER JOIN invoices ... WHERE invoices.id IS NULL" },
                { id: "b", text: "users LEFT JOIN invoices ... WHERE invoices.id IS NULL" },
                { id: "c", text: "users LEFT JOIN invoices ... WHERE invoices.id IS NOT NULL" },
                { id: "d", text: "invoices LEFT JOIN users ... WHERE users.id IS NULL" },
              ],
              correct: ["b"],
              explanation:
                "Only a LEFT JOIN produces rows with NULL invoice columns, and the IS NULL filter keeps exactly those. An INNER JOIN has no such rows to find.",
            },
            {
              prompt: "An INNER JOIN returns rows from the left table that have no match on the right.",
              kind: "true_false",
              options: [
                { id: "true", text: "True" },
                { id: "false", text: "False" },
              ],
              correct: ["false"],
              explanation:
                "An INNER JOIN returns only rows that match on both sides. Unmatched left rows are dropped; use a LEFT JOIN to keep them.",
            },
            {
              prompt:
                "You INNER JOIN users to events and run COUNT(*). Each user has many events. What does the number count?",
              kind: "single",
              options: [
                { id: "a", text: "Users" },
                { id: "b", text: "Events (one row per user-event pair)" },
                { id: "c", text: "Distinct event names" },
                { id: "d", text: "Users who have at least one event" },
              ],
              correct: ["b"],
              explanation:
                "After the join, each row is one event. COUNT(*) counts those rows. To count people, use COUNT(DISTINCT u.id).",
            },
            {
              prompt: "Which situations commonly cause join fan-out? Select all that apply.",
              kind: "multi",
              options: [
                { id: "a", text: "Joining on a column that is not unique on the right side" },
                { id: "b", text: "Joining a one-to-many table and then summing a column from the parent table" },
                { id: "c", text: "Selecting fewer columns in the SELECT list" },
                { id: "d", text: "Adding ORDER BY to the query" },
              ],
              correct: ["a", "b"],
              explanation:
                "Fan-out happens when one left row matches many right rows. Summing a parent-level amount after that repeats the amount once per child. Choosing columns or sorting does not change the number of rows.",
            },
            {
              prompt:
                "A query uses users u LEFT JOIN invoices i ON i.user_id = u.id WHERE i.paid_at >= '2026-01-01'. Why does it behave like an INNER JOIN?",
              kind: "single",
              options: [
                { id: "a", text: "LEFT JOIN is ignored whenever WHERE is present" },
                { id: "b", text: "The comparison is not true for NULL paid_at, so unmatched users are filtered out" },
                { id: "c", text: "Dates cannot be compared in a LEFT JOIN" },
                { id: "d", text: "PostgreSQL rewrites every LEFT JOIN as INNER JOIN" },
              ],
              correct: ["b"],
              explanation:
                "Unmatched users have NULL in paid_at, and NULL >= a date is unknown, which WHERE treats as false. Put the date condition in the ON clause to keep unmatched users.",
            },
          ],
        },
      ],
    },
    {
      title: "Counting users and time",
      lessons: [
        {
          key: "sql-groupby-article",
          title: "GROUP BY, HAVING and counting the right thing",
          kind: "article",
          durationSec: 420,
          bodyMd: `Aggregation turns many rows into few. \`GROUP BY\` decides what one output row represents; aggregate functions summarise everything inside each group.

\`\`\`sql
SELECT plan, COUNT(*) AS users
FROM users
GROUP BY plan
ORDER BY users DESC;
\`\`\`

Every selected column must either appear in \`GROUP BY\` or be wrapped in an aggregate such as \`COUNT\`, \`SUM\`, \`AVG\`, \`MIN\` or \`MAX\`.

## Three ways to COUNT

| Expression | Counts |
|---|---|
| \`COUNT(*)\` | all rows in the group |
| \`COUNT(col)\` | rows where \`col\` is not NULL |
| \`COUNT(DISTINCT col)\` | distinct non-NULL values of \`col\` |

On an events table, "how many people created a note last week" is a \`COUNT(DISTINCT user_id)\` question. \`COUNT(*)\` would answer "how many notes".

\`\`\`sql
SELECT COUNT(*)                AS note_events,
       COUNT(DISTINCT user_id) AS people
FROM events
WHERE name = 'note_created'
  AND occurred_at >= DATE '2026-03-02'
  AND occurred_at <  DATE '2026-03-09';
\`\`\`

Notice the half-open interval: \`>=\` the start and \`<\` the end. It never double-counts midnight and works for timestamps as well as dates. Avoid \`BETWEEN\` for timestamp ranges, because it includes the upper bound.

## WHERE filters rows, HAVING filters groups

\`WHERE\` runs before grouping, so it cannot see aggregates. \`HAVING\` runs after.

\`\`\`sql
SELECT user_id, COUNT(*) AS notes
FROM events
WHERE name = 'note_created'
GROUP BY user_id
HAVING COUNT(*) >= 10;
\`\`\`

This returns users who created ten or more notes. Put every condition you can in \`WHERE\`, since it shrinks the data early, and use \`HAVING\` only for conditions on aggregates.

## Grouping by time

\`date_trunc\` rounds a timestamp down to the start of a unit:

\`\`\`sql
SELECT date_trunc('week', occurred_at)::date AS week,
       COUNT(DISTINCT user_id)               AS weekly_active_users
FROM events
GROUP BY 1
ORDER BY 1;
\`\`\`

In PostgreSQL, weeks start on Monday. \`GROUP BY 1\` refers to the first selected column. It is fine for quick exploration, but name the column in production queries so that reordering the \`SELECT\` list cannot silently change the grouping.

## Two habits

1. Write the sentence "one row of the result is one ___" before you write \`GROUP BY\`.
2. When a number looks too good, swap \`COUNT(*)\` for \`COUNT(DISTINCT id)\` and see whether it moves.`,
        },
        {
          key: "sql-dates",
          title: "Dates, time zones and date_trunc",
          kind: "video",
          durationSec: 510,
          videoFile: V.bunny,
          bodyMd:
            "Priya shows why a signup at 23:30 in Sydney lands on a different day than in Los Angeles, and how to convert timestamps with AT TIME ZONE before truncating. You will group events by day, week and month and learn which boundary each one uses.",
        },
        {
          key: "sql-cte-article",
          title: "CTEs: making long queries readable",
          kind: "article",
          durationSec: 360,
          bodyMd: `A common table expression (CTE) names a subquery with \`WITH\`, so a long query reads top to bottom like a short story instead of inside out like a nest of brackets.

\`\`\`sql
WITH signups AS (
  SELECT id AS user_id, signed_up_at
  FROM users
  WHERE signed_up_at >= DATE '2026-01-01'
    AND signed_up_at <  DATE '2026-02-01'
),
first_notes AS (
  SELECT user_id, MIN(occurred_at) AS first_note_at
  FROM events
  WHERE name = 'note_created'
  GROUP BY user_id
)
SELECT COUNT(*)          AS signups,
       COUNT(f.user_id)  AS created_a_note
FROM signups s
LEFT JOIN first_notes f ON f.user_id = s.user_id;
\`\`\`

Read each block as a step: *who signed up in January*, *when did each person first create a note*, *combine them*. Because the second CTE is already grouped to one row per user, the join cannot multiply rows. That is the biggest practical benefit: you fix the grain of each input before joining.

## Conventions that help reviewers

- Name each CTE after what one row *is*: \`signups\`, \`first_notes\`, \`weekly_active\`, not \`t1\` and \`t2\`.
- Keep each CTE to one job: filter, aggregate or join, not all three.
- Select only the columns later steps need.
- End with a short final \`SELECT\` that reads like the question you were asked.

## Do CTEs cost performance?

It depends on the database. Before PostgreSQL 12, every CTE was materialised, which acted as an optimisation fence. From version 12, a non-recursive CTE that is referenced once and has no side effects is inlined into the main query like a subquery. You can force either behaviour with \`WITH x AS MATERIALIZED (...)\` or \`NOT MATERIALIZED\`. Other warehouses make their own choices, so measure rather than assume.

## When not to use one

For a two-line subquery used once, inline it. CTEs earn their place when a step has a meaningful name, when it is used twice, or when you need to debug: you can run the query up to any CTE by ending it with \`SELECT * FROM that_cte\` and inspecting the intermediate rows.

## Try it

Rewrite the anti-join from the joins lesson so the list of January signups is a CTE, then add a second CTE for users with at least one invoice. Compare the result with the original query. They should return the same users.`,
        },
        {
          key: "sql-wau",
          title: "Building a weekly active users query",
          kind: "video",
          durationSec: 660,
          videoFile: V.dream,
          bodyMd:
            "Starting from a blank editor, Priya builds a weekly active users query in four steps: define activity, truncate to weeks, count distinct users and compare to the previous week with a self-join. She also shows how to exclude the current, incomplete week so the last bar on the chart is not misleadingly low.",
        },
      ],
    },
    {
      title: "From question to analysis",
      lessons: [
        {
          key: "sql-funnel",
          title: "Funnels and retention cohorts",
          kind: "video",
          durationSec: 720,
          videoFile: V.sintel,
          bodyMd:
            "Build a three-step funnel (signed up, created a note, shared a note) and a week-by-week retention table using CTEs. Priya explains the difference between a strict funnel, where steps must occur in order, and a loose one, and how each choice changes the conversion rate you report.",
        },
        {
          key: "sql-capstone",
          title: "Capstone: did January signups activate?",
          kind: "assignment",
          dueAfterDays: 45,
          durationSec: 3000,
          bodyMd: `Your product manager asks: **"Of the people who signed up in January 2026, what share created their first note within seven days of signing up, and does it differ by plan?"**

Use the course schema:

- \`users(id, email, signed_up_at, plan, country)\`
- \`events(id, user_id, name, occurred_at)\`, where \`name = 'note_created'\` marks a created note
- \`invoices(id, user_id, amount_cents, paid_at)\`

### What to submit

1. One PostgreSQL query that returns one row per plan with three columns: \`signups\`, \`activated\` (created a note within 7 days; the window starts at \`signed_up_at\`) and \`activation_rate\` as a percentage rounded to one decimal place.
2. Three to five sentences for the product manager: the headline result, one caveat, and one follow-up question you would ask.

### How it is graded (100 points)

- **40:** correct grain and denominator. People who never created a note must still count as signups.
- **20:** correct seven-day window and half-open date ranges.
- **20:** readable structure: CTEs named for what a row is, and no \`SELECT *\`.
- **20:** interpretation that states the number plainly, names a real caveat (for example small plan sizes or time zone handling), and avoids claiming causes the data cannot show.

Priya grades submissions within a few days and leaves written feedback on the query itself.`,
        },
        {
          key: "sql-wrap",
          title: "Where to go next",
          kind: "video",
          durationSec: 300,
          videoFile: V.steel,
          bodyMd:
            "A short wrap-up of the patterns you have practised and how they fit together in a weekly metrics review. Priya points to the next steps: window functions for rankings and running totals, query plans for slow reports, and a few habits for reviewing other people's SQL.",
        },
      ],
    },
  ],
};

// ---------------------------------------------------------------- course: Accessible Interface Design
const a11yCourse: SeedCourse = {
  key: "a11y",
  slug: "accessible-interface-design",
  title: "Accessible Interface Design",
  subtitle: "Design for contrast, keyboard use, screen readers and forms that meet WCAG 2.2 AA from the first mock-up.",
  summary: `Accessibility is not a layer you add at the end. It is a set of decisions about colour, type, structure and interaction that you make while designing. This course gives interface designers the working knowledge to make those decisions confidently, and to hand developers specs that already meet WCAG 2.2 level AA.

You will learn where contrast ratios come from and how to check them, how focus order and visible focus work for keyboard and switch users, how headings and landmarks give screen reader users a map of the page, and how to design forms that explain themselves when something goes wrong.

The course finishes with an audit of a real screen using the same checklist the instructor uses in design reviews. No coding is required, but you will read short HTML and CSS snippets.`,
  outcomes: [
    "Explain WCAG's four principles and what conformance level AA requires of a design",
    "Calculate and check contrast ratios for text, icons and component boundaries",
    "Design visible, logical focus states and specify keyboard behaviour for custom components",
    "Structure pages with headings and landmarks that make sense when read aloud",
    "Design form labels, hints and error messages that meet WCAG 2.2 AA",
    "Audit a screen against a checklist and write findings a developer can act on",
  ],
  level: "intermediate",
  category: "design",
  instructor: "mateo",
  status: "published",
  modules: [
    {
      title: "Why accessibility is design work",
      lessons: [
        {
          key: "a11y-welcome",
          title: "Welcome and what we will audit",
          kind: "video",
          durationSec: 360,
          isPreview: true,
          videoFile: V.dream,
          bodyMd:
            "Mateo introduces the course structure and the sample checkout screen you will keep returning to. He explains the difference between an accessibility checklist and an accessibility habit, and shows the audit template you will complete in the final module.",
        },
        {
          key: "a11y-wcag-article",
          title: "The four WCAG principles and what level AA asks of you",
          kind: "article",
          durationSec: 360,
          isPreview: true,
          bodyMd: `The Web Content Accessibility Guidelines (WCAG) are the shared yardstick for accessible digital design. Version 2.1 was published by the W3C in 2018 and version 2.2 in October 2023. Version 2.2 adds to 2.1 rather than replacing it, so a design that meets 2.2 also meets 2.1.

## POUR: the four principles

Every success criterion belongs to one of four principles, remembered as **POUR**.

| Principle | The question | A design example |
|---|---|---|
| **Perceivable** | Can people sense the content? | Text contrast, captions for video, text alternatives for images |
| **Operable** | Can people use the controls? | Everything works by keyboard, targets are big enough, no flashing content |
| **Understandable** | Can people follow it? | Clear labels, predictable navigation, helpful error messages |
| **Robust** | Will it work with different software? | Real buttons and links, names and roles that assistive technology can read |

## Levels: A, AA and AAA

Each success criterion has a conformance level:

- **A** is the minimum. Failing these blocks some people completely, for example content that cannot be reached by keyboard.
- **AA** is the target most laws and procurement rules point to. It covers the common barriers: 4.5:1 text contrast, visible focus, error suggestions, resizable text and more.
- **AAA** is the highest level. It is valuable, but the W3C notes that AAA cannot be met for all content, so it is used selectively, for example 7:1 contrast for body text.

When someone says "we need to be accessible", ask which version and level. "WCAG 2.2 AA" is a concrete, testable answer.

## What AA asks of a designer

Many criteria are decided in design, long before code:

1. **Colour and contrast** (1.4.3, 1.4.11): ratios for text and for the parts of controls people need to see.
2. **Information not by colour alone** (1.4.1).
3. **Reflow and resize** (1.4.4, 1.4.10): layouts that work at 200% zoom and at 320 CSS pixels wide without two-dimensional scrolling.
4. **Focus** (2.4.7, 2.4.11): a visible indicator that is not hidden behind sticky bars.
5. **Target size** (2.5.8, new in 2.2): pointer targets at least 24 by 24 CSS pixels, with some exceptions.
6. **Labels and errors** (3.3.1 to 3.3.3): fields that say what they need and what went wrong.

## What conformance does not mean

Meeting AA does not guarantee that every person finds the product easy to use. It means you removed the barriers the guidelines can test for. Treat WCAG as the floor, then test with real assistive technology and, where you can, with real people.

## In this course

Each module takes one cluster of criteria and shows you the design decision, the check, and the handoff note you would give a developer.`,
        },
        {
          key: "a11y-people",
          title: "Permanent, temporary and situational: who you are designing for",
          kind: "video",
          durationSec: 480,
          videoFile: V.sintel,
          bodyMd:
            "A broken wrist, a bright train platform and a person who is blind all need the same thing from your interface: more than one way to perceive and operate it. Mateo uses this permanent, temporary and situational spectrum to show how accessible choices improve the experience for everyone, and why a small group of users is a poor reason to skip them.",
        },
      ],
    },
    {
      title: "Colour and contrast",
      lessons: [
        {
          key: "a11y-contrast-article",
          title: "Contrast ratios: where the numbers come from",
          kind: "article",
          durationSec: 420,
          bodyMd: `Low contrast is the most common accessibility failure on the web, and the easiest to prevent at design time.

## The formula

WCAG defines contrast as a ratio between the *relative luminance* of two colours, where luminance runs from 0 (black) to 1 (white):

\`\`\`text
contrast = (L_lighter + 0.05) / (L_darker + 0.05)
\`\`\`

The 0.05 term accounts for ambient light. White on black gives (1 + 0.05) / (0 + 0.05) = **21:1**, the maximum possible. Identical colours give **1:1**.

Relative luminance is computed from the sRGB values after removing gamma encoding, and it weights green most heavily because the eye is most sensitive to it. You never calculate it by hand; tools do. What matters is knowing the thresholds.

## The thresholds at level AA

| What | Minimum ratio | Criterion |
|---|---|---|
| Body text | **4.5:1** | 1.4.3 |
| Large text: at least 24 px regular, or 18.66 px bold (18 pt and 14 pt) | **3:1** | 1.4.3 |
| Parts of controls needed to identify them (input borders, checkbox outlines), and meaningful icons or chart marks | **3:1** against adjacent colours | 1.4.11 |

Exempt: purely decorative elements, disabled controls, logos, and text that is part of an inactive component. Placeholder text is *not* exempt. If it carries meaning, it needs 4.5:1.

## Worked examples on a white background

- \`#767676\` grey on white is **4.54:1**. It is the lightest neutral grey that passes for body text.
- \`#777777\` is **4.48:1**. One step lighter, and it fails. The difference is invisible to many designers and decisive to an auditor.
- \`#595959\` on white is **7:1**, enough even for the AAA body text criterion.

## Text over images and gradients

The ratio must hold *wherever the text sits*. Test the lightest part of the image behind dark text, or the darkest part behind light text. A semi-opaque scrim behind the text is the dependable fix.

## Dark mode is a separate design

Passing in light mode says nothing about dark mode. Check every token pair in both themes, and remember that thin, light text on a dark background can look blurrier than the reverse.

## Handoff habit

In your design tokens, record the *pairs* that are approved ("text-muted on surface: 5.1:1") rather than a loose list of colours. Developers then cannot combine a safe colour with an unsafe background by accident.`,
        },
        {
          key: "a11y-contrast-tools",
          title: "Checking contrast in Figma and the browser",
          kind: "video",
          durationSec: 600,
          videoFile: V.steel,
          bodyMd:
            "Mateo checks the sample checkout screen with a contrast plugin in the design tool and with the colour picker in browser developer tools. He shows how to test text on photos, how to read the pass and fail results, and how to document an approved colour pair in your tokens.",
        },
        {
          key: "a11y-not-colour",
          title: "Not by colour alone",
          kind: "video",
          durationSec: 420,
          videoFile: V.bunny,
          bodyMd:
            "Red and green charts, required fields marked only in red, and links distinguished only by hue all fail people with colour vision deficiency. Mateo redesigns each example using icons, text, patterns and underlines, and shows how to preview colour blindness in your design tool.",
        },
        {
          key: "a11y-contrast-quiz",
          title: "Quiz: contrast and colour",
          kind: "quiz",
          durationSec: 420,
          passScore: 80,
          maxAttempts: 0,
          questions: [
            {
              prompt: "What is the minimum contrast ratio for normal-size body text at WCAG AA?",
              kind: "single",
              options: [
                { id: "a", text: "3:1" },
                { id: "b", text: "4.5:1" },
                { id: "c", text: "7:1" },
                { id: "d", text: "21:1" },
              ],
              correct: ["b"],
              explanation:
                "Criterion 1.4.3 requires 4.5:1 for normal text. 7:1 is the AAA level (1.4.6), and 21:1 is simply the maximum any pair can reach.",
            },
            {
              prompt: "What is the minimum contrast ratio for large text at WCAG AA?",
              kind: "single",
              options: [
                { id: "a", text: "3:1" },
                { id: "b", text: "4.5:1" },
                { id: "c", text: "2:1" },
                { id: "d", text: "No minimum applies" },
              ],
              correct: ["a"],
              explanation:
                "Large text (at least 18 pt, or 14 pt bold) only needs 3:1, because bigger letterforms stay legible at lower contrast.",
            },
            {
              prompt: "Black text on a white background has the highest contrast ratio that WCAG can express, 21:1.",
              kind: "true_false",
              options: [
                { id: "true", text: "True" },
                { id: "false", text: "False" },
              ],
              correct: ["true"],
              explanation:
                "With luminances of 1 and 0 the formula gives (1 + 0.05) / (0 + 0.05) = 21. No colour pair can exceed it.",
            },
            {
              prompt:
                "Under criterion 1.4.11 (Non-text Contrast), which of these need at least 3:1 against adjacent colours? Select all that apply.",
              kind: "multi",
              options: [
                { id: "a", text: "The border of a text input that is needed to see where the field is" },
                { id: "b", text: "An icon button with no text label" },
                { id: "c", text: "A decorative background illustration" },
                { id: "d", text: "A disabled button" },
              ],
              correct: ["a", "b"],
              explanation:
                "Parts of controls required to identify them, and graphics that carry meaning, need 3:1. Decorative graphics and disabled controls are exempt.",
            },
            {
              prompt: "Which design breaks criterion 1.4.1, Use of Color?",
              kind: "single",
              options: [
                { id: "a", text: "An invalid field turns red and also shows the text \"Enter a valid email\"" },
                { id: "b", text: "A chart uses two line colours and also direct labels on each line" },
                { id: "c", text: "Links inside body text differ from the surrounding text only by being blue" },
                { id: "d", text: "A required field shows an asterisk and the words \"(required)\"" },
              ],
              correct: ["c"],
              explanation:
                "If hue is the only cue, people who cannot distinguish it cannot find the link. Add an underline, or ensure 3:1 contrast between link and body text plus another cue on focus and hover.",
            },
            {
              prompt:
                "Mid-grey text #777777 on white has a ratio of about 4.48:1. What is the result for 16 px regular body text?",
              kind: "single",
              options: [
                { id: "a", text: "It passes AA" },
                { id: "b", text: "It fails AA, which needs 4.5:1" },
                { id: "c", text: "It passes, because contrast under 5:1 is rounded up" },
                { id: "d", text: "It is exempt because grey is a neutral colour" },
              ],
              correct: ["b"],
              explanation:
                "WCAG does not round. 4.48:1 is below 4.5:1, so it fails. #767676 is the lightest neutral grey that passes on white.",
            },
          ],
        },
      ],
    },
    {
      title: "Keyboard, focus and structure",
      lessons: [
        {
          key: "a11y-focus-article",
          title: "Focus, order and visible focus",
          kind: "article",
          durationSec: 420,
          bodyMd: `Keyboard users, switch users and many screen reader users move through an interface by *focus*: the single element that currently receives key presses. Designing focus means deciding where it starts, which way it travels, and how you can see it.

## What must work

- **Everything operable by keyboard** (2.1.1): any action available to a mouse is available from the keyboard.
- **No keyboard traps** (2.1.2): focus that enters a component can always leave it.
- **Meaningful order** (2.4.3): focus follows the reading order, normally top to bottom and left to right in left-to-right languages.
- **Focus visible** (2.4.7): you can always see where focus is.
- **Focus not obscured** (2.4.11, new in WCAG 2.2): the focused element is not entirely hidden by sticky headers, cookie banners or chat widgets.
- **Bypass blocks** (2.4.1): a way to skip repeated navigation, usually a "Skip to content" link.

## Visible focus in CSS

The browser draws a default outline. The common mistake is to remove it:

\`\`\`css
/* Do not do this on its own */
button:focus { outline: none; }
\`\`\`

If you restyle focus, replace the outline with something at least as clear. A good indicator has 3:1 contrast against the colours around it (1.4.11) and is thick enough to notice:

\`\`\`css
:focus-visible {
  outline: 3px solid #1B4DB1;
  outline-offset: 2px;
}
\`\`\`

\`:focus-visible\` shows the ring for keyboard navigation and hides it for most mouse clicks, which answers the usual objection to focus rings.

## Native elements first

A \`<button>\` is focusable, responds to Enter and Space, and announces itself as a button. A \`<div onclick>\` does none of this. When you design a custom component, specify which native element it should be built from and what each key does. For example, Arrow keys move between tabs in a tab list.

## tabindex in one paragraph

\`tabindex="0"\` adds an element to the natural tab order. \`tabindex="-1"\` makes it focusable by script but not by Tab, which is how you move focus to a dialog or an error summary. Avoid positive values: they override the natural order and are very hard to maintain.

## Dialogs and menus

When a modal dialog opens, move focus into it, keep Tab inside it while it is open, close it with Escape, and return focus to the control that opened it. Annotate all four behaviours in your design spec. They are the most frequently forgotten.

## Design check

Put your mouse aside and tab through your own mock-up. Say aloud where focus lands next. If you cannot predict it, neither can a user.`,
        },
        {
          key: "a11y-keyboard",
          title: "A keyboard-only walkthrough",
          kind: "video",
          durationSec: 600,
          videoFile: V.dream,
          bodyMd:
            "Mateo unplugs his mouse and works through the sample checkout using only Tab, Shift+Tab, Enter, Space and the arrow keys. Along the way he finds a skipped field, a focus ring that disappears on dark backgrounds and a date picker that traps focus, and then shows how each would be specified in a design handoff.",
        },
        {
          key: "a11y-structure",
          title: "Headings, landmarks and a screen reader tour",
          kind: "video",
          durationSec: 720,
          videoFile: V.sintel,
          bodyMd:
            "Hear the same page read by a screen reader before and after a structural clean-up. Mateo explains how heading levels, landmark regions and link text create the map that blind users navigate by, and gives a simple rule: if your page outline reads like a sensible table of contents, you are most of the way there.",
        },
        {
          key: "a11y-keyboard-quiz",
          title: "Quiz: keyboard and focus",
          kind: "quiz",
          durationSec: 360,
          passScore: 80,
          maxAttempts: 3,
          questions: [
            {
              prompt: "Which element is natively focusable and can be activated with both Enter and Space?",
              kind: "single",
              options: [
                { id: "a", text: "A div with an onclick handler" },
                { id: "b", text: "A span styled to look like a button" },
                { id: "c", text: "A button element" },
                { id: "d", text: "A paragraph with a pointer cursor" },
              ],
              correct: ["c"],
              explanation:
                "A real button element is focusable, announced as a button and activated by Enter and Space with no extra code. Divs and spans need tabindex, a role and key handlers to imitate it.",
            },
            {
              prompt: "What does tabindex=\"0\" do?",
              kind: "single",
              options: [
                { id: "a", text: "Removes the element from keyboard navigation" },
                { id: "b", text: "Puts the element first in the tab order" },
                { id: "c", text: "Adds the element to the natural tab order, in document position" },
                { id: "d", text: "Makes the element focusable only with a mouse" },
              ],
              correct: ["c"],
              explanation:
                "tabindex=\"0\" makes an otherwise non-interactive element reachable in its normal place in the DOM order. tabindex=\"-1\" is the one that removes it from Tab but allows scripted focus.",
            },
            {
              prompt: "Setting positive tabindex values (1, 2, 3...) is the recommended way to control tab order.",
              kind: "true_false",
              options: [
                { id: "true", text: "True" },
                { id: "false", text: "False" },
              ],
              correct: ["false"],
              explanation:
                "Positive values jump ahead of the natural order and are fragile as the page changes. Fix the DOM order instead.",
            },
            {
              prompt: "A modal dialog opens. Where should keyboard focus go?",
              kind: "single",
              options: [
                { id: "a", text: "It stays on the button that opened the dialog" },
                { id: "b", text: "Into the dialog, and back to the opening button when it closes" },
                { id: "c", text: "To the browser address bar" },
                { id: "d", text: "To the last focusable element on the page" },
              ],
              correct: ["b"],
              explanation:
                "Focus should move into the dialog so keyboard and screen reader users land in the new content, stay inside while it is open, and return to the trigger on close.",
            },
            {
              prompt: "Which approaches keep focus visible (criterion 2.4.7)? Select all that apply.",
              kind: "multi",
              options: [
                { id: "a", text: "A clear :focus-visible outline with enough contrast" },
                { id: "b", text: "Leaving the browser's default outline in place when you have no replacement" },
                { id: "c", text: "Using outline: none and adding no other indicator" },
                { id: "d", text: "Showing the focus style only on hover" },
              ],
              correct: ["a", "b"],
              explanation:
                "Either a deliberate indicator or the default outline satisfies the criterion. Removing the outline with no replacement, or tying it to hover, leaves keyboard users without a visible position.",
            },
            {
              prompt: "What problem does WCAG 2.2 criterion 2.4.11, Focus Not Obscured (Minimum), address?",
              kind: "single",
              options: [
                { id: "a", text: "Focus indicators that are too thin" },
                { id: "b", text: "A focused element being entirely hidden by sticky headers or banners" },
                { id: "c", text: "Screen readers that skip headings" },
                { id: "d", text: "Links without underlines" },
              ],
              correct: ["b"],
              explanation:
                "When a sticky header or cookie banner covers the focused control, keyboard users cannot see what they are about to activate. The criterion requires it to be at least partly visible.",
            },
          ],
        },
      ],
    },
    {
      title: "Forms, motion and testing",
      lessons: [
        {
          key: "a11y-forms-article",
          title: "Forms that explain themselves",
          kind: "article",
          durationSec: 420,
          bodyMd: `Forms are where accessibility failures cost the most. A person who cannot complete the form cannot sign up, check out or apply.

## Every field needs a visible, programmatic label

\`\`\`html
<label for="email">Email address</label>
<input id="email" name="email" type="email" autocomplete="email" required>
\`\`\`

A label (criteria 3.3.2, 1.3.1 and 4.1.2) must be visible and tied to the field, so a screen reader announces it on focus and a click on the label focuses the field. A placeholder is not a label: it disappears as soon as someone types, usually has low contrast, and is not reliably announced.

## Hints and format requirements

Put hints *before* the field is filled, not only after it fails. Link them so they are read with the label:

\`\`\`html
<label for="pw">Password</label>
<input id="pw" type="password" aria-describedby="pw-hint" autocomplete="new-password">
<p id="pw-hint">At least 8 characters.</p>
\`\`\`

## Errors: say what, where and how to fix

- **Identify the error in text** (3.3.1). Do not rely on a red border alone.
- **Suggest a fix** (3.3.3, AA). "Enter a date like 14/03/2026" beats "Invalid".
- **Say it next to the field**, link it with \`aria-describedby\`, and mark the field \`aria-invalid="true"\`.
- **After a failed submit**, move focus to an error summary at the top, or to the first invalid field, so keyboard and screen reader users learn that something went wrong. The summary should link to each field.

\`\`\`html
<div role="alert" tabindex="-1" id="error-summary">
  <h2>There is a problem</h2>
  <ul>
    <li><a href="#email">Enter an email address like name@example.com</a></li>
  </ul>
</div>
\`\`\`

## Autofill and input purpose

Use \`autocomplete\` tokens such as \`given-name\`, \`email\` and \`street-address\` (criterion 1.3.5). They let browsers and password managers fill fields, which helps people with motor or memory difficulties.

## Prevent costly mistakes

For legal, financial or data-deleting submissions, criterion 3.3.4 asks that the action be reversible, checked or confirmed. A final review step is the usual pattern.

## Design checklist

1. Every field has a visible label above or beside it.
2. Required and optional fields are marked in words, not colour.
3. Hints are visible before errors occur.
4. Error text is specific, polite and next to the field.
5. Touch targets are at least 24 by 24 CSS pixels, with comfortable spacing.`,
        },
        {
          key: "a11y-motion",
          title: "Motion, animation and reduced motion",
          kind: "video",
          durationSec: 480,
          videoFile: V.steel,
          bodyMd:
            "Parallax scrolling, auto-playing carousels and large zoom transitions can cause nausea or distraction for people with vestibular disorders. Mateo covers the prefers-reduced-motion setting, how to design a calm alternative for each animation, and the rule that anything moving for more than five seconds needs a pause control.",
        },
        {
          key: "a11y-audit",
          title: "Assignment: audit one screen",
          kind: "assignment",
          durationSec: 3600,
          bodyMd: `Choose a signup, checkout or settings screen from a product you use or have designed. A single screen is enough; depth matters more than breadth.

### Checks to run

1. **Contrast:** measure at least five pairs (body text, secondary text, a button label, an input border and an icon). Record the hex values and the ratio for each.
2. **Colour alone:** find one place where state or meaning is carried by colour only, or confirm there is none.
3. **Keyboard:** tab through the screen. Note the focus order, any element you cannot reach, and where the focus indicator is missing or weak.
4. **Structure:** list the headings and landmarks you would expect a screen reader to announce.
5. **Forms:** check labels, hints and error messages for each field.
6. **Zoom:** view the screen at 200% and at 320 CSS pixels wide, and describe what breaks.

### What to submit

A findings table with the columns ID, what you found, WCAG criterion, severity (blocker, serious or minor) and a specific fix. Add a short paragraph naming the three issues you would fix first and why.

### Grading (100 points)

- **30:** accuracy of measurements and criteria
- **25:** coverage of all six checks
- **25:** fixes specific enough for a developer to implement
- **20:** sensible prioritisation

Mateo reads every submission and replies with written feedback.`,
        },
        {
          key: "a11y-habit",
          title: "Making accessibility a team habit",
          kind: "video",
          durationSec: 300,
          videoFile: V.bunny,
          bodyMd:
            "Mateo closes with the routines that keep a product accessible after launch: an accessibility line in every design review, contrast pairs stored in tokens, and a ten-minute keyboard pass before each release. He also shows how to report an issue so that it gets fixed rather than debated.",
        },
      ],
    },
  ],
};

// ---------------------------------------------------------------- course: TypeScript from the Ground Up
const tsCourse: SeedCourse = {
  key: "ts",
  slug: "typescript-from-the-ground-up",
  title: "TypeScript from the Ground Up",
  subtitle: "Learn types, narrowing and generics by building up from plain JavaScript, with strict mode on from day one.",
  summary: `TypeScript adds a type system to JavaScript, and that single addition changes how you write, refactor and debug code. This course starts with no assumed TypeScript knowledge, only that you have written a little JavaScript, and builds up to the type features you will use daily in a real codebase.

You will learn how the compiler infers and checks types, how to model data with interfaces and unions, how narrowing lets the compiler follow your logic, and how generics make code reusable without losing safety. A dedicated lesson covers the boundary that types cannot guard by themselves: data that arrives at runtime from an API.

The course finishes with an assignment where you type a small API client under strict mode. Lessons use TypeScript 5.x and work in any editor with the TypeScript language service, such as VS Code.`,
  outcomes: [
    "Annotate variables and functions, and let the compiler infer the rest",
    "Model data with interfaces, type aliases, unions and literal types",
    "Use narrowing and discriminated unions so the compiler follows your control flow",
    "Write generic functions and types with constraints, and apply the built-in utility types",
    "Configure tsconfig with strict mode and read compiler errors without panic",
    "Treat external data as unknown and validate it before trusting it",
  ],
  level: "beginner",
  category: "web-development",
  instructor: "elena",
  status: "published",
  modules: [
    {
      title: "Types you use every day",
      lessons: [
        {
          key: "ts-welcome",
          title: "Welcome: what TypeScript is and is not",
          kind: "video",
          durationSec: 360,
          isPreview: true,
          videoFile: V.steel,
          bodyMd:
            "Elena explains what the compiler does, why types disappear at runtime, and what kinds of bugs TypeScript catches and which it cannot. You will install Node, create a project and see your first red squiggle before the end of the video.",
        },
        {
          key: "ts-primitives-article",
          title: "Primitive types, inference and annotations",
          kind: "article",
          durationSec: 420,
          isPreview: true,
          bodyMd: `TypeScript is JavaScript plus a compile-time layer that checks how values are used. The checker reads your code, works out the type of every expression, and reports mismatches before the program runs. Types are erased when the code is compiled to JavaScript, so they cost nothing at runtime, and for the same reason they cannot check anything at runtime.

## The primitives

JavaScript has seven primitive types, and TypeScript names all of them: \`string\`, \`number\`, \`boolean\`, \`bigint\`, \`symbol\`, \`null\` and \`undefined\`. Note the lowercase. \`String\` with a capital refers to the wrapper object and is almost never what you want.

\`\`\`ts
const title: string = "Intro to TypeScript";
const lessons: number = 12;
const published: boolean = false;
\`\`\`

## Let the compiler infer

You rarely need those annotations. When you initialise a variable, TypeScript infers its type:

\`\`\`ts
let count = 0;            // number
count = "zero";           // Error: Type 'string' is not assignable to type 'number'.

const level = "beginner"; // type is the literal "beginner"
let mood = "calm";        // type is string
\`\`\`

Two things to notice. First, the error appears in your editor as you type, long before a user meets the bug. Second, \`const\` infers the narrowest type, the literal \`"beginner"\`, because a \`const\` can never change, while \`let\` widens to \`string\`.

## Where annotations are required

Annotate **function parameters**, because the compiler cannot guess what callers will pass, and anything you declare without a value:

\`\`\`ts
function formatDuration(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  return minutes + " min";
}

let selected: string | undefined;
\`\`\`

Return types are inferred, but writing them on exported functions documents your intent and stops an accidental change from silently altering your public API.

## null and undefined

With \`strictNullChecks\` on (part of \`strict\`, covered in a later lesson), \`null\` and \`undefined\` are separate types rather than members of every type. That is why \`let selected: string | undefined\` must declare the possibility, and why the compiler forces you to handle it before you call \`selected.toUpperCase()\`.

## any: the escape hatch

A value of type \`any\` switches the checker off for that value. It also spreads quietly: much of what you compute from an \`any\` is \`any\` too. Prefer \`unknown\`, which a later lesson covers, when you truly do not know the type.

## Practice

In a scratch file, declare \`let id = 42\` and try to assign a string to it. Then change it to \`const id = 42\` and hover over the variable in your editor. Predict the type before you hover.`,
        },
        {
          key: "ts-objects",
          title: "Arrays, tuples and object types",
          kind: "video",
          durationSec: 540,
          videoFile: V.bunny,
          bodyMd:
            "Elena types arrays two ways, builds a tuple for a coordinate pair and describes an object with optional and readonly properties. She also demonstrates excess property checks, which catch typos in object literals that JavaScript would silently accept.",
        },
      ],
    },
    {
      title: "Shaping data",
      lessons: [
        {
          key: "ts-interfaces",
          title: "Interfaces and type aliases",
          kind: "video",
          durationSec: 600,
          videoFile: V.dream,
          bodyMd:
            "When should you write an interface and when a type alias? Elena shows that they overlap for object shapes, then covers the differences: interfaces can be extended and merged, while type aliases can name unions, tuples and mapped types. She finishes with a simple team convention you can adopt.",
        },
        {
          key: "ts-unions",
          title: "Union and literal types",
          kind: "video",
          durationSec: 540,
          videoFile: V.sintel,
          bodyMd:
            "A union says a value can be one of several types. Elena uses string literal unions to replace enums for things like course levels and status values, and shows how the compiler rejects a misspelt value at the call site. Next lesson's reading picks up with narrowing.",
        },
        {
          key: "ts-narrowing-article",
          title: "Narrowing: how the compiler follows your logic",
          kind: "article",
          durationSec: 480,
          bodyMd: `A value that can be several types is a *union*, such as \`string | number\`. You cannot use a member that only one of the types has until you prove which one you hold. That proof is called **narrowing**, and the compiler tracks it through \`if\`, \`switch\` and early returns.

## typeof, truthiness and equality

\`\`\`ts
function pad(value: string | number): string {
  if (typeof value === "number") {
    return value.toFixed(1);   // value: number
  }
  return value.trim();         // value: string
}

function greet(name: string | null) {
  if (!name) return "Hello, guest";
  return "Hello, " + name.toUpperCase(); // name: string
}
\`\`\`

\`typeof\` narrows primitives. Beware one quirk: \`typeof null\` is \`"object"\`, so \`typeof x === "object"\` does not exclude \`null\`. Remember too that truthiness checks treat \`0\` and the empty string as false, which can narrow away valid values.

## in and instanceof

\`\`\`ts
type Video = { src: string; durationSec: number };
type Article = { body: string };

function describe(item: Video | Article) {
  if ("src" in item) {
    return "Video, " + item.durationSec + " s"; // item: Video
  }
  return item.body.length + " characters";       // item: Article
}
\`\`\`

The \`in\` operator checks for a property. \`instanceof\` narrows to a class, for example \`if (err instanceof TypeError)\`.

## Discriminated unions

The most reliable pattern is a union whose members share a literal-typed property, the *discriminant*:

\`\`\`ts
type Result =
  | { kind: "ok"; value: number }
  | { kind: "error"; message: string };

function show(r: Result): string {
  switch (r.kind) {
    case "ok":
      return "Value " + r.value;
    case "error":
      return "Failed: " + r.message;
  }
}
\`\`\`

Checking \`r.kind\` narrows \`r\` to one member, so \`r.value\` is visible only in the \`"ok"\` branch.

## Exhaustiveness with never

Add a default branch that assigns the leftover value to \`never\`:

\`\`\`ts
default: {
  const unreachable: never = r;
  return unreachable;
}
\`\`\`

If someone later adds a third member to \`Result\`, then \`r\` is no longer \`never\` in that branch and the compiler reports an error at every \`switch\` that forgot to handle it. That is a refactoring safety net you get for free.

## Assertions are not narrowing

Writing \`value as string\` tells the compiler to believe you. It performs no check. Use narrowing when you can prove the type, and reserve assertions for facts the compiler cannot see.`,
        },
        {
          key: "ts-narrowing-quiz",
          title: "Quiz: unions and narrowing",
          kind: "quiz",
          durationSec: 420,
          passScore: 70,
          maxAttempts: 0,
          questions: [
            {
              prompt: "What does typeof null evaluate to in JavaScript?",
              kind: "single",
              options: [
                { id: "a", text: "\"null\"" },
                { id: "b", text: "\"object\"" },
                { id: "c", text: "\"undefined\"" },
                { id: "d", text: "\"empty\"" },
              ],
              correct: ["b"],
              explanation:
                "It is a long-standing quirk of the language. That is why typeof x === \"object\" does not rule out null, and you must check x !== null separately.",
            },
            {
              prompt: "Inside which condition is a value of type string | number narrowed to string?",
              kind: "single",
              options: [
                { id: "a", text: "if (typeof value === \"string\")" },
                { id: "b", text: "if (value.length)" },
                { id: "c", text: "if (value as string)" },
                { id: "d", text: "if (value !== 0)" },
              ],
              correct: ["a"],
              explanation:
                "typeof checks are recognised by the compiler as narrowing. Accessing .length directly is an error on a union, and an assertion does not narrow anything.",
            },
            {
              prompt: "TypeScript types still exist at runtime and can be inspected from JavaScript code.",
              kind: "true_false",
              options: [
                { id: "true", text: "True" },
                { id: "false", text: "False" },
              ],
              correct: ["false"],
              explanation:
                "Types are erased during compilation. At runtime you only have plain JavaScript values, which is why external data must be validated.",
            },
            {
              prompt: "What makes a union a discriminated union?",
              kind: "single",
              options: [
                { id: "a", text: "Every member is a class" },
                { id: "b", text: "Every member has a shared property with a distinct literal type, such as kind" },
                { id: "c", text: "It contains exactly two members" },
                { id: "d", text: "It includes null or undefined" },
              ],
              correct: ["b"],
              explanation:
                "A shared literal-typed property lets a switch or if on that property narrow the whole object to one member.",
            },
            {
              prompt:
                "A switch over a discriminated union ends with default: const x: never = value. What is the purpose?",
              kind: "single",
              options: [
                { id: "a", text: "It makes the code run faster" },
                { id: "b", text: "It causes a compile error if a new union member is not handled" },
                { id: "c", text: "It throws an exception at runtime" },
                { id: "d", text: "It removes the union from the emitted JavaScript" },
              ],
              correct: ["b"],
              explanation:
                "If every member is handled, value has type never there and the assignment compiles. Add a new member and the assignment fails, pointing you to the switch to update.",
            },
            {
              prompt: "Which of these narrow a union type? Select all that apply.",
              kind: "multi",
              options: [
                { id: "a", text: "The in operator, as in \"src\" in item" },
                { id: "b", text: "instanceof checks against a class" },
                { id: "c", text: "A type assertion such as value as string" },
                { id: "d", text: "typeof checks against primitive type names" },
              ],
              correct: ["a", "b", "d"],
              explanation:
                "in, instanceof and typeof are all recognised by the compiler. An assertion just overrides the compiler and gives no runtime guarantee.",
            },
          ],
        },
      ],
    },
    {
      title: "Functions and generics",
      lessons: [
        {
          key: "ts-functions",
          title: "Typing functions, callbacks and return values",
          kind: "video",
          durationSec: 600,
          videoFile: V.steel,
          bodyMd:
            "Elena covers parameter and return annotations, optional and default parameters, rest parameters and function types for callbacks. She also explains void versus undefined and why a callback typed to return void may still return a value.",
        },
        {
          key: "ts-generics-article",
          title: "Generics: reusable types",
          kind: "article",
          durationSec: 480,
          bodyMd: `Suppose you write a function that returns the first element of an array. Typed for numbers it is useless for strings, and typed with \`any\` it loses information. A **generic** introduces a *type parameter*, a placeholder the compiler fills in at each call.

\`\`\`ts
function first<T>(items: T[]): T | undefined {
  return items[0];
}

const n = first([10, 20, 30]);   // number | undefined
const s = first(["a", "b"]);     // string | undefined
\`\`\`

You did not write \`first<number>(...)\`. The compiler **inferred** \`T\` from the argument. Read \`<T>\` as "for any type T, call it T in this signature".

## Constraints with extends

An unconstrained \`T\` could be anything, so you can do almost nothing with it. A constraint states what \`T\` must at least have:

\`\`\`ts
function byId<T extends { id: string }>(items: T[], id: string): T | undefined {
  return items.find(item => item.id === id);
}

byId([{ id: "a1", title: "SQL" }], "a1"); // returns the full object type
byId([1, 2, 3], "a1");                    // Error: number has no id
\`\`\`

The return type is still the caller's full \`T\`, not just \`{ id: string }\`, so no information is lost.

## Generic types

Types can have parameters too:

\`\`\`ts
type ApiResponse<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

type Course = { id: string; title: string };

declare function getCourse(id: string): Promise<ApiResponse<Course>>;
\`\`\`

\`Promise<Course>\` and \`Array<Course>\` (the same as \`Course[]\`) are generic types you already use. Parameters can have defaults: \`type Box<T = string> = { value: T }\`.

## Guidelines

- Use a type parameter only when it relates two or more positions, such as an input and an output. If \`T\` appears once in a signature, a plain type usually does the job.
- Name a single parameter \`T\`, and use descriptive names such as \`TItem\` and \`TKey\` when there are several.
- Let inference work. Specify type arguments explicitly only when inference gives the wrong answer.
- Prefer constraints over \`any\`. \`<T extends object>\` is more honest than \`any\`.

## Keys of an object

\`keyof\` combines well with generics to build safe property access:

\`\`\`ts
function pluck<T, K extends keyof T>(obj: T, key: K): T[K] {
  return obj[key];
}

const course = { id: "c1", title: "SQL", lessons: 15 };
const lessons = pluck(course, "lessons"); // number
// pluck(course, "price");                // Error: "price" is not a key of course
\`\`\``,
        },
        {
          key: "ts-utility",
          title: "Utility types: Partial, Pick, Omit and Record",
          kind: "video",
          durationSec: 540,
          videoFile: V.bunny,
          bodyMd:
            "Rather than copying a type and editing it, derive it. Elena builds an update form type with Partial, a card type with Pick, a public user type with Omit and a lookup table with Record, and shows how all four are implemented with mapped types you could write yourself.",
        },
        {
          key: "ts-generics-quiz",
          title: "Quiz: generics and utility types",
          kind: "quiz",
          durationSec: 360,
          passScore: 80,
          maxAttempts: 3,
          questions: [
            {
              prompt:
                "Given function first<T>(items: T[]): T | undefined, what is the type of first([1, 2, 3])?",
              kind: "single",
              options: [
                { id: "a", text: "any" },
                { id: "b", text: "number[]" },
                { id: "c", text: "number | undefined" },
                { id: "d", text: "T | undefined" },
              ],
              correct: ["c"],
              explanation:
                "The compiler infers T as number from the argument, so the return type becomes number | undefined.",
            },
            {
              prompt: "What does the constraint in <T extends { id: string }> require?",
              kind: "single",
              options: [
                { id: "a", text: "T must be exactly the type { id: string } and nothing more" },
                { id: "b", text: "T must have at least an id property of type string" },
                { id: "c", text: "T must be a class" },
                { id: "d", text: "T must be a string" },
              ],
              correct: ["b"],
              explanation:
                "extends sets a lower bound, not an exact match. Objects with extra properties are accepted, and the extra properties are preserved in the inferred type.",
            },
            {
              prompt: "Partial<T> makes every property of T required.",
              kind: "true_false",
              options: [
                { id: "true", text: "True" },
                { id: "false", text: "False" },
              ],
              correct: ["false"],
              explanation:
                "Partial makes every property optional. Required<T> does the opposite.",
            },
            {
              prompt: "Which utility type builds an object type with keys K and values of type V?",
              kind: "single",
              options: [
                { id: "a", text: "Pick<K, V>" },
                { id: "b", text: "Record<K, V>" },
                { id: "c", text: "Omit<K, V>" },
                { id: "d", text: "Readonly<K, V>" },
              ],
              correct: ["b"],
              explanation:
                "Record<K, V> maps each key in K to the type V, for example Record<Level, number> for a count per course level.",
            },
            {
              prompt: "Which of these are built-in TypeScript utility types? Select all that apply.",
              kind: "multi",
              options: [
                { id: "a", text: "Pick" },
                { id: "b", text: "Omit" },
                { id: "c", text: "Readonly" },
                { id: "d", text: "Reverse" },
              ],
              correct: ["a", "b", "c"],
              explanation:
                "Pick, Omit and Readonly all ship with TypeScript. There is no Reverse utility type.",
            },
          ],
        },
      ],
    },
    {
      title: "Working in a real codebase",
      lessons: [
        {
          key: "ts-tsconfig",
          title: "tsconfig and strict mode",
          kind: "video",
          durationSec: 480,
          videoFile: V.dream,
          bodyMd:
            "Walk through a minimal tsconfig.json and the flags that matter: target, module, strict, noUncheckedIndexedAccess and skipLibCheck. Elena explains what strict switches on, why it is easier to start with it than to add it later, and how to migrate an existing project one directory at a time.",
        },
        {
          key: "ts-unknown-article",
          title: "Data you do not control: unknown and runtime checks",
          kind: "article",
          durationSec: 420,
          bodyMd: `TypeScript checks the code you wrote against the types you declared. It cannot check data that arrives while the program runs: an API response, a form field, a value read from \`localStorage\`. At that boundary, the type system is only as honest as you make it.

## The any trap

\`JSON.parse\` returns \`any\`, and so does \`response.json()\`. This compiles without complaint:

\`\`\`ts
type User = { id: number; name: string };

const user: User = JSON.parse(text); // text could be anything
console.log(user.name.toUpperCase()); // crashes if name is missing
\`\`\`

Annotating \`: User\` did not validate anything. It simply silenced the checker. The same is true of the assertion \`JSON.parse(text) as User\`.

## unknown forces you to check

\`unknown\` is the type-safe sibling of \`any\`: you can assign anything to it, but you cannot use it until you narrow it.

\`\`\`ts
const raw: unknown = JSON.parse(text);
raw.name; // Error: 'raw' is of type 'unknown'.
\`\`\`

## Write a type guard

A **type guard** is a function whose return type, \`value is User\`, tells the compiler what \`true\` means. This version relies on the improved \`in\` narrowing from TypeScript 4.9:

\`\`\`ts
function isUser(value: unknown): value is User {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value && typeof value.id === "number" &&
    "name" in value && typeof value.name === "string"
  );
}

const raw: unknown = JSON.parse(text);
if (isUser(raw)) {
  console.log(raw.name.toUpperCase()); // raw: User
} else {
  console.error("Unexpected response shape");
}
\`\`\`

Inside the \`if\` the compiler treats \`raw\` as \`User\`. The guard does the real checking at runtime, and the type predicate only reports the result. If your guard is wrong, the compiler will not notice, so keep guards small and test them.

## Schema libraries

For large payloads, hand-written guards become tedious. Libraries such as Zod, Valibot and io-ts describe a shape once and give you both a runtime validator and the static type derived from it. The principle is the same: validate at the boundary, then trust the type inside.

## A rule of thumb

- Inside your program, trust your types.
- At every boundary (network, storage, user input, environment variables), start from \`unknown\` and validate.
- Never use \`as\` to convert untrusted data.`,
        },
        {
          key: "ts-api-client",
          title: "Assignment: type a small API client",
          kind: "assignment",
          durationSec: 3300,
          bodyMd: `You are given the JSON shape of a courses endpoint and asked to build a tiny, strictly typed client around it. The endpoint returns:

\`\`\`json
{
  "items": [
    { "id": "c1", "title": "SQL", "level": "beginner", "durationMin": 240 }
  ],
  "nextPage": 2
}
\`\`\`

\`level\` is \`"beginner"\`, \`"intermediate"\` or \`"advanced"\`, and \`nextPage\` is a number or \`null\`.

### Build

1. Type aliases \`Level\`, \`Course\` and \`CoursePage\`.
2. A type guard \`isCoursePage(value: unknown): value is CoursePage\` that checks the shape at runtime, including that \`level\` is one of the three literals.
3. A generic \`Result<T>\` as a discriminated union: \`ok: true\` with \`data\`, or \`ok: false\` with an error message.
4. \`fetchCourses(page: number): Promise<Result<CoursePage>>\` that calls \`fetch\`, handles non-200 responses and validates the body with your guard.
5. A generic helper \`groupBy<T, K extends string>(items: T[], key: (item: T) => K): Partial<Record<K, T[]>>\`, used to group courses by level.

### Rules

Compile with \`"strict": true\`. No \`any\`, and no \`as\` assertions on data that comes from \`fetch\`.

### Submit

Paste your code and one paragraph describing a place where the compiler caught a mistake of yours.

### Grading (100 points)

- **30:** types model the data accurately
- **25:** the guard validates at runtime and narrows correctly
- **25:** \`Result\` and \`groupBy\` are generic and used correctly
- **20:** strict-mode clean, readable, and failures are handled

Elena reviews submissions within a week.`,
        },
        {
          key: "ts-next",
          title: "Where to go next",
          kind: "video",
          durationSec: 300,
          videoFile: V.sintel,
          bodyMd:
            "A short tour of what to learn after this course: mapped and conditional types, declaration files, type-safe routing and schema validation libraries. Elena also shares how she reads an unfamiliar type error: start at the last line, then work upward.",
        },
      ],
    },
  ],
};

// ---------------------------------------------------------------- course: Writing Clear Technical Docs
const docsCourse: SeedCourse = {
  key: "docs",
  slug: "writing-clear-technical-docs",
  title: "Writing Clear Technical Docs",
  subtitle: "A practical method for guides, references and examples that readers can follow on the first try.",
  summary: `Good documentation is the difference between a tool people adopt and a tool people abandon after the first error. This course teaches the practical craft of writing for developers and other technical readers: choosing the right kind of page, structuring it around a task, writing clear sentences and keeping examples correct.

You will learn the four kinds of documentation (tutorials, how-to guides, reference and explanation), why mixing them produces confusing pages, and how to rewrite a weak README step by step. We cover plain-language rules, code samples that actually run, and error messages and troubleshooting sections that save support time.

The course is for engineers, support staff and product people who write docs occasionally and want a repeatable method. No specific tooling is required. Examples use Markdown.`,
  outcomes: [
    "Choose the right kind of documentation for a reader's goal: learn, do, look up or understand",
    "Structure a how-to guide with prerequisites, numbered steps, verification and troubleshooting",
    "Rewrite long, passive sentences into short, direct instructions",
    "Write code samples that are complete, copyable and tested",
    "Document errors with their cause and fix, not just the message",
    "Set up a lightweight review and maintenance routine for docs",
  ],
  level: "beginner",
  category: "writing",
  instructor: "elena",
  status: "published",
  modules: [
    {
      title: "Start with the reader",
      lessons: [
        {
          key: "docs-welcome",
          title: "Welcome: why docs fail",
          kind: "video",
          durationSec: 300,
          isPreview: true,
          videoFile: V.bunny,
          bodyMd:
            "Elena shares three real support tickets that came from documentation, not code: a missing prerequisite, an outdated command and a page that answered a question nobody asked. You will see the course project, a made-up command-line tool whose README you will rewrite in the assignment.",
        },
        {
          key: "docs-four-kinds-article",
          title: "Four kinds of documentation",
          kind: "article",
          durationSec: 420,
          isPreview: true,
          bodyMd: `A page that tries to teach, instruct, list facts and justify design decisions all at once does none of them well. The documentation framework known as **Diátaxis**, described by Daniele Procida, separates documentation into four kinds according to what the reader needs at that moment.

| Kind | Reader's need | Orientation | Example title |
|---|---|---|---|
| **Tutorial** | "I want to learn" | Learning, guided by you | Build your first dashboard |
| **How-to guide** | "I want to get this done" | A goal | How to rotate an API key |
| **Reference** | "I need the facts" | Information | API endpoint: POST /v1/keys |
| **Explanation** | "I want to understand" | Understanding | Why keys expire |

## Tutorials

A tutorial is a lesson. You, the author, take a beginner by the hand through a short, achievable project. Success is the learner's confidence, not a deep understanding of every detail. Keep each step small, make sure every step produces a visible result, and do not stop to explain alternatives. If it fails at step four, the learner blames themselves, so test it with someone who has never seen the product.

## How-to guides

A how-to guide serves someone who already knows the basics and has a specific goal. Title it with the task, assume competence and give a sequence of actions. Skip the history lesson. Branches and variations belong here ("if you use a proxy, also set...") because real jobs have conditions.

## Reference

Reference describes the machinery: every parameter, every field, every error code. It should be complete, consistent and neutral. Use the same structure on every page so readers can scan. Do not teach in reference. Link out instead.

## Explanation

Explanation answers "why". It discusses design decisions, trade-offs, history and alternatives. It is the place for opinions and context, and the only kind of page you read away from the keyboard.

## Why mixing hurts

Imagine a how-to guide that stops after each command to explain how tokens are signed. The reader in the middle of a task has to scroll past theory, and the reader looking for theory finds it buried between commands. Splitting the content makes each page shorter and easier to maintain, and lets you link between them ("For background, read Why keys expire").

## Try it

Open a doc you use often and label each section tutorial, how-to, reference or explanation. If a section is more than one kind, note where you would cut it.`,
        },
        {
          key: "docs-reader-goal",
          title: "Finding the reader's goal",
          kind: "video",
          durationSec: 480,
          videoFile: V.dream,
          bodyMd:
            "Before writing, ask who is reading and what they are trying to get done. Elena demonstrates a one-paragraph reader profile and the \"job to be done\" sentence, and shows how to mine support tickets and search logs to find the real questions behind a page.",
        },
      ],
    },
    {
      title: "Writing the guide",
      lessons: [
        {
          key: "docs-howto-article",
          title: "Structuring a how-to guide",
          kind: "article",
          durationSec: 480,
          bodyMd: `A how-to guide helps a reader complete one real task. When it is well structured, someone can follow it at four on a Friday afternoon with half their attention and still succeed.

## The skeleton

\`\`\`text
Title: How to <do the task>
One-sentence summary of the outcome
Before you begin   (prerequisites)
Steps              (numbered, one action each)
Verify             (how to know it worked)
Troubleshoot       (the two or three likely failures)
Next steps         (links)
\`\`\`

## A title with a verb

"How to rotate an API key" tells the reader at a glance that they are in the right place. "API keys" does not. Search engines and in-page search both reward the task phrase people actually type.

## Open with the outcome

Start with one sentence: "This guide shows how to replace an API key without downtime." The reader decides within two seconds whether to continue.

## Prerequisites

List what must be true *before* step 1: permissions, tools and versions, and earlier setup. Link to the guide that covers each. Missing prerequisites are the most common reason a correct guide still fails.

## One action per step

Each step should do one thing and begin with a verb. Put the command or setting directly under it. For example:

1. Create the new key: \`pocket keys create --name ci-2026-03\`. Copy the value shown, because it appears only once.
2. Add the key to your CI secrets as \`POCKET_KEY\`.
3. Re-run the latest pipeline.
4. Delete the old key: \`pocket keys delete old-key-id\`.

## Say what the reader should see

After a step that changes something, state the expected result: "The command prints \`Key created\` and a value starting with \`pk_\`." Without it, the reader cannot tell success from silent failure.

## Verify at the end

Give a check the reader can run: "Run \`pocket whoami\`. The output should show the new key's name." Then they know the whole sequence worked, not just the last step.

## Troubleshooting inside the guide

Add the two or three failures you actually see in support tickets, each as symptom, cause and fix:

- **Error: permission denied.** Your role cannot manage keys. Ask an admin for the Key Manager role.

## Keep it a guide

Link out for theory ("Why keys expire") and for full option lists. If you find yourself writing a third paragraph of background, it belongs in an explanation page.

## Checklist before you publish

1. Could someone follow it without asking you a question?
2. Is every command copy-pasteable?
3. Did you run it from a clean setup?`,
        },
        {
          key: "docs-readme-demo",
          title: "Rewriting a README, live",
          kind: "video",
          durationSec: 660,
          videoFile: V.sintel,
          bodyMd:
            "Elena takes a real-world style README that opens with a feature list and buries the install command, and rewrites it in five passes: reader, outcome, prerequisites, steps and verification. Each pass is a few minutes, so you can pause and try the same edit on your own project.",
        },
        {
          key: "docs-plain-article",
          title: "Clear sentences: plain-language rules for technical writing",
          kind: "article",
          durationSec: 420,
          bodyMd: `Technical readers are often busy, distracted or reading in their second language. Plain language is not "dumbing down". It is removing every obstacle that is not the idea itself.

## Eight rules that cover most edits

1. **Use active voice.** "The server rejects the request" beats "The request is rejected by the server". Active voice names who does what, and that is what troubleshooting needs.
2. **One idea per sentence.** Aim for an average of about 20 words and split anything over 30.
3. **Front-load the point.** Put the condition first, then the action: "If the build fails, check the logs." Or lead with the action when it always applies.
4. **Use the imperative for steps.** "Click **Save**", not "You should now click the Save button".
5. **Choose one name and keep it.** If the thing is a "workspace" in the first paragraph, do not call it a "project" or an "environment" later. Readers assume a new word means a new thing.
6. **Define terms on first use.** Briefly, in the sentence or with a link.
7. **Cut filler.** Words like *simply*, *just*, *easily*, *obviously* and *of course* make readers feel stupid when the step is hard for them.
8. **Avoid ambiguous "it" and "this".** Repeat the noun when the reference could be unclear.

## Before and after

> **Before:** In order to make it possible for the deployment to be rolled back, it is recommended that a snapshot be taken by you prior to running the migration.
>
> **After:** Take a snapshot before you run the migration. You can then roll back the deployment.

The after version is much shorter, names the actor and puts the actions in the order they happen.

> **Before:** Simply click the button to easily export.
>
> **After:** Click **Export**.

## Lists and tables

Use a numbered list when order matters and a bulleted list when it does not. Keep list items parallel: each starts with the same kind of word. Use a table for facts with attributes, such as options and their default values.

## Formatting

Put UI labels in bold, and put commands, file names and values in \`code font\`. Never rely on colour alone to convey meaning. Write link text that makes sense out of context, such as "read the migration guide", never "click here".

## A quick editing pass

1. Read it aloud. Where you stumble, readers will too.
2. Search for passive constructions such as "is configured by" and test whether the active version reads better.
3. Delete the first sentence of each paragraph. If nothing is lost, leave it out.
4. Run a spell-check, then check product names and capitalisation against your style guide.`,
        },
        {
          key: "docs-kinds-quiz",
          title: "Quiz: kinds of docs and clear writing",
          kind: "quiz",
          durationSec: 360,
          passScore: 80,
          maxAttempts: 0,
          questions: [
            {
              prompt: "Which kind of documentation is oriented towards learning, guided step by step by the author?",
              kind: "single",
              options: [
                { id: "a", text: "Tutorial" },
                { id: "b", text: "How-to guide" },
                { id: "c", text: "Reference" },
                { id: "d", text: "Explanation" },
              ],
              correct: ["a"],
              explanation:
                "A tutorial is a lesson for a beginner. A how-to guide serves someone with a specific goal, reference lists facts, and explanation discusses background and reasons.",
            },
            {
              prompt: "Which is the best title for a how-to guide?",
              kind: "single",
              options: [
                { id: "a", text: "API keys" },
                { id: "b", text: "How to rotate an API key" },
                { id: "c", text: "About our key management philosophy" },
                { id: "d", text: "Keys: overview" },
              ],
              correct: ["b"],
              explanation:
                "A how-to title names the task in the words a reader would search for. The others describe a topic, not a job.",
            },
            {
              prompt: "A reference page should spend several paragraphs explaining why each design decision was made.",
              kind: "true_false",
              options: [
                { id: "true", text: "True" },
                { id: "false", text: "False" },
              ],
              correct: ["false"],
              explanation:
                "Reference should be complete, consistent and neutral. Put the reasoning in an explanation page and link to it.",
            },
            {
              prompt: "Which rewrite is best for \"You can simply click the Export button to easily download the file\"?",
              kind: "single",
              options: [
                { id: "a", text: "Click Export to download the file." },
                { id: "b", text: "The Export button can be clicked in order to download the file." },
                { id: "c", text: "Simply press Export, which is easy." },
                { id: "d", text: "It is possible to use Export for downloads." },
              ],
              correct: ["a"],
              explanation:
                "It uses the imperative, one action and no filler. Words like simply and easily can make readers feel they are failing when a step is hard for them.",
            },
            {
              prompt: "Which items belong in the prerequisites section of a how-to guide? Select all that apply.",
              kind: "multi",
              options: [
                { id: "a", text: "The permission or role the reader needs" },
                { id: "b", text: "The tool versions that the steps assume" },
                { id: "c", text: "A history of how the project started" },
                { id: "d", text: "A marketing summary of the product's benefits" },
              ],
              correct: ["a", "b"],
              explanation:
                "Prerequisites are things that must be true before step 1. History and marketing do not help someone complete the task and belong elsewhere.",
            },
          ],
        },
      ],
    },
    {
      title: "Reference, examples and errors",
      lessons: [
        {
          key: "docs-reference",
          title: "The anatomy of a reference page",
          kind: "video",
          durationSec: 540,
          videoFile: V.steel,
          bodyMd:
            "Elena designs a reference template for a command: synopsis, arguments, options table, exit codes, examples and related commands. She explains why consistency matters more than eloquence in reference, and when to generate pages from source instead of writing them by hand.",
        },
        {
          key: "docs-samples-article",
          title: "Code samples that work",
          kind: "article",
          durationSec: 420,
          bodyMd: `Readers copy code first and read prose second. A broken sample costs more trust than a missing paragraph.

## Make every sample complete

A snippet should run as shown, or the page should say what is missing. Include imports, required setup and the exact command. Compare these two:

\`\`\`js
// Incomplete: where does client come from?
const keys = await client.keys.list();
\`\`\`

\`\`\`js
import { PocketClient } from "pocket-sdk";

const client = new PocketClient({ apiKey: process.env.POCKET_KEY });
const keys = await client.keys.list();
console.log(keys.length);
\`\`\`

The second is longer and far more useful.

## Make it copy-paste safe

- Do not include shell prompts (\`$\`) inside the block people will copy. Show the command alone, and put output in a separate block.
- Use placeholders that cannot be mistaken for real values, and mark them: \`YOUR_API_KEY\` or \`<project-id>\`. Never publish a real secret, even an expired one.
- Prefer one command per block, or use continuation characters carefully so multi-line commands paste correctly.
- Give a language tag on every fenced block so highlighting and copy buttons work.

## Show the expected output

\`\`\`bash
curl -s https://api.example.com/v1/keys -H "Authorization: Bearer YOUR_API_KEY"
\`\`\`

\`\`\`json
{ "keys": [{ "id": "key_123", "name": "ci", "created": "2026-03-04" }] }
\`\`\`

Readers compare what they see with what you show. Trim long outputs with an ellipsis comment, and say that you did.

## Use realistic, consistent data

Names like \`foo\` and \`bar\` hide what a field is for. Use values a real user might have, and reuse the same example project across pages so readers do not re-learn the context each time. Use the reserved domains example.com and example.org for URLs and email addresses.

## Say which versions

State the language or tool version a sample was written for, and the release in which behaviour changed. Pin versions in install commands where reproducibility matters.

## Test the samples

Samples rot when the product changes. Keep them in files that your CI can run and include them in the page from there, or extract the fenced blocks and execute them in a test job. A sample that fails a build is found by you, not by a reader.

## Comment sparingly

Comments should explain *why*, or call out a non-obvious line, not repeat the code. For long samples, link to a complete repository.`,
        },
        {
          key: "docs-errors",
          title: "Error messages and troubleshooting sections",
          kind: "video",
          durationSec: 480,
          videoFile: V.bunny,
          bodyMd:
            "A good error message says what happened, why, and what to do next. Elena rewrites three cryptic errors from a command-line tool, then shows how to turn the ten most frequent support questions into a troubleshooting section organised by symptom rather than by cause.",
        },
      ],
    },
    {
      title: "Keeping docs alive",
      lessons: [
        {
          key: "docs-as-code",
          title: "Docs as code: review, links and CI",
          kind: "video",
          durationSec: 540,
          videoFile: V.dream,
          bodyMd:
            "Store docs in the same repository as the code, review them in the same pull request and check them in CI. Elena sets up a Markdown linter, a broken-link check and a rule that a pull request touching a command must touch its page, and explains how to do the same with a hosted docs tool.",
        },
        {
          key: "docs-rewrite-assignment",
          title: "Assignment: rewrite a weak README as a how-to guide",
          kind: "assignment",
          durationSec: 2700,
          bodyMd: `You are the new maintainer of **pocket-cli**, a made-up command-line tool for managing API keys. Its README currently says, in summary: "pocket-cli is a very powerful tool. Simply install it and the keys can easily be managed by you. Configuration is done in the config file, which has many options. If something goes wrong, check your setup. Run pocket keys create to make a key, but make sure you have the right permissions first."

### Your task

1. Write a how-to guide titled "How to create and rotate an API key with pocket-cli", between 250 and 500 words. Invent sensible details (commands, outputs, an error), but keep them consistent.
2. Include a one-sentence outcome, prerequisites, numbered steps with one action each, expected output after at least two steps, a verification step, and a troubleshooting entry with symptom, cause and fix.
3. Add a short reference table of three command options (name, default, what it does).
4. Add three sentences explaining which edits mattered most and which of the four documentation kinds you deliberately left out.

### Grading (100 points)

- **30:** structure follows the how-to skeleton
- **25:** clear, active, plain sentences with no filler
- **20:** copy-pasteable commands and believable outputs
- **15:** the reference table is consistent and complete
- **10:** the reflection shows you separated documentation kinds

Elena reads every submission and replies with comments.`,
        },
        {
          key: "docs-maintenance",
          title: "Reviews, ownership and retiring old pages",
          kind: "video",
          durationSec: 360,
          videoFile: V.sintel,
          bodyMd:
            "Docs without owners decay. Elena shows how to assign each page an owner and a review date, how to use analytics and failed searches to decide what to fix first, and how to retire a page properly with a redirect instead of leaving a stale copy for search engines to find.",
        },
      ],
    },
  ],
};

// ---------------------------------------------------------------- course: Experimentation for Product Teams (long title)
const expCourse: SeedCourse = {
  key: "exp",
  slug: "experimentation-for-product-teams",
  title: "Experimentation for Product Teams: Designing, Running and Reading A/B Tests Without Fooling Yourself",
  subtitle: "Turn ideas into testable hypotheses, size your tests, and make decisions you can defend.",
  summary: `Most product ideas sound good, and many of them do nothing. A well-run A/B test is the cheapest way to find out which is which, and a badly run one is the cheapest way to fool an entire team. This course teaches the full loop: turning an idea into a testable hypothesis, picking metrics, sizing the test, running it cleanly and reading the result honestly.

The statistics are introduced only as far as you need them. You will calculate a sample size by hand, learn what a p-value does and does not say, spot a sample ratio mismatch, and understand why checking results every morning inflates false positives.

The course is for product managers, analysts and engineers who already know basic SQL and averages. It ends with an assignment: write the brief for a realistic experiment and defend every number in it.`,
  outcomes: [
    "Turn a product idea into a falsifiable hypothesis with one primary metric and sensible guardrails",
    "Choose the randomisation unit and estimate sample size and duration for a target effect",
    "Interpret p-values and confidence intervals without the common misreadings",
    "Detect sample ratio mismatch, peeking and multiple-comparison problems before trusting a result",
    "Segment results carefully and explain what a test can and cannot tell you",
    "Write an experiment brief and communicate a decision to non-specialists",
  ],
  level: "intermediate",
  category: "product",
  instructor: "priya",
  status: "published",
  modules: [
    {
      title: "Why and what to test",
      lessons: [
        {
          key: "exp-welcome",
          title: "Welcome: what an experiment can and cannot tell you",
          kind: "video",
          durationSec: 360,
          isPreview: true,
          videoFile: V.dream,
          bodyMd:
            "Priya opens with two real-sounding stories: a redesign that was celebrated and quietly cost signups, and a tiny wording change that mattered more than anyone expected. You will learn why randomisation is what gives an experiment its power, and how the course project, a checkout test, will run through every module.",
        },
        {
          key: "exp-hypothesis-article",
          title: "From idea to hypothesis to metric",
          kind: "article",
          durationSec: 420,
          isPreview: true,
          bodyMd: `"Let's make onboarding better" is a wish, not an experiment. An experiment starts when you can say what you will change, what you expect to move, and why.

## A hypothesis has four parts

> If we **[change]** for **[audience]**, then **[metric]** will **[direction and size]**, because **[reason]**.

Example: *If we show a three-step checklist to new accounts on day one, the share who create their first project within seven days will rise by at least 3 percentage points, because the checklist removes the "what do I do now?" moment.*

The "because" matters. It makes the idea falsifiable in a useful way: if the number moves but the reason is wrong, you have learned something different from what you think.

## One primary metric

Pick **one** primary metric before the test starts. It decides the outcome. Good ones are:

- **Close to the change.** Checklist completion is too close to prove value, and revenue in 90 days is too far and too noisy. Seven-day activation sits in the middle.
- **Sensitive.** It must move enough to be seen in the time you have.
- **Measured per randomisation unit.** "Share of new accounts that activate" works. "Average revenue per page view" can mislead when the unit is a user.

## Guardrail and diagnostic metrics

- **Guardrail metrics** are things you refuse to make worse: page load time, support contacts, cancellations, error rate. You do not try to improve them. You watch for harm.
- **Diagnostic metrics** explain *why* the primary moved: checklist step completion, time to first project, which step people abandon.

A common mistake is making every interesting number a goal. Ten primary metrics are no metric at all, because one of them is almost certain to look significant by chance (see the pitfalls lesson).

## Minimum detectable effect

Decide the smallest improvement that would justify shipping and maintaining the change. This is the **minimum detectable effect** (MDE). It is a business judgement, not a statistical one: a 0.1 point lift in activation might be worth millions at a large company and nothing at a small one. The MDE drives the sample size, so settle it now.

## A pre-test checklist

1. Hypothesis written in the four-part form.
2. Primary metric defined precisely, including the time window.
3. Guardrails listed, with thresholds.
4. MDE agreed with the person who will decide.
5. Decision rule stated in advance: "ship if the primary improves and no guardrail degrades beyond X".`,
        },
        {
          key: "exp-metrics",
          title: "Primary, guardrail and diagnostic metrics",
          kind: "video",
          durationSec: 540,
          videoFile: V.steel,
          bodyMd:
            "Priya takes the checkout test and builds its metric set on screen: completed orders per visitor as primary, refund rate and page latency as guardrails, and step-by-step drop-off as diagnostics. She also shows how to write a metric definition so precisely that two analysts compute the same number.",
        },
      ],
    },
    {
      title: "Designing the test",
      lessons: [
        {
          key: "exp-sample-size-article",
          title: "Sample size and power",
          kind: "article",
          durationSec: 480,
          bodyMd: `Run a test too small and you will miss real effects. Run it too large and you waste time you could spend on the next idea. Sample size planning makes the trade-off explicit.

## Four quantities, one relationship

| Quantity | Typical value | Meaning |
|---|---|---|
| Baseline rate | measured from data | Current value of the primary metric, for example 10% |
| MDE | agreed with the decider | Smallest change worth detecting, for example +1 percentage point |
| Significance level, α | 0.05 | Accepted rate of false positives when there is no effect |
| Power, 1 − β | 0.80 | Chance of detecting an effect of at least the MDE if it is real |

Fix any three and the fourth follows. In practice you fix baseline, α and power, and use the sample size formula to find how much traffic the MDE demands.

## A rule of thumb you can do in your head

For a conversion-style metric with 80% power and α = 0.05 (two-sided), the number of users **per variant** is approximately:

\`\`\`text
n ≈ 16 × p × (1 − p) / δ²
\`\`\`

where \`p\` is the baseline rate and \`δ\` is the absolute change you want to detect. This is Lehr's rule of thumb.

**Worked example.** Baseline activation is 10% and the MDE is one percentage point.

\`\`\`text
n ≈ 16 × 0.10 × 0.90 / 0.01²
  = 16 × 0.09 / 0.0001
  = 14,400 users per variant
\`\`\`

An exact calculation gives about 14,700, so the shortcut is close enough for planning.

## From users to days

If 2,000 eligible new accounts arrive per day and you split them 50/50, you need roughly 29,000 users in total, which takes about 15 days. Round up to **whole weeks** (here, two weeks), because behaviour differs by weekday and a test that covers a partial week over-weights some days.

## Three things the formula teaches

1. **Halving the MDE quadruples the sample size**, because δ is squared. Detecting +0.5 points needs about 58,000 per variant in our example.
2. **Low baselines are expensive.** Rarer events have more relative noise.
3. **Power is not optional.** A test with 30% power that finds "no significant difference" has not shown there is no effect. It has shown that it was too small to tell.

## What to write down

Before launch, record baseline, MDE, α, power, the sample size per variant and the planned end date. When the end date arrives, you read the result. You do not stop early because the number looks good, as the pitfalls lesson explains.`,
        },
        {
          key: "exp-unit",
          title: "Choosing the randomisation unit",
          kind: "video",
          durationSec: 480,
          videoFile: V.bunny,
          bodyMd:
            "Should you randomise by visitor, user, account or session? Priya explains the rule: randomise at the level where the experience is shared, and analyse at the same level. She uses a team workspace feature as the example, where randomising by user would let colleagues see different versions of the same page.",
        },
        {
          key: "exp-calculator",
          title: "Sizing a test with a calculator and by hand",
          kind: "video",
          durationSec: 660,
          videoFile: V.sintel,
          bodyMd:
            "Priya sizes the checkout test two ways: with the rule of thumb from the reading and with an online sample size calculator. She compares the answers, shows how the result changes with the MDE and baseline, and turns the number into a calendar plan that covers whole weeks.",
        },
        {
          key: "exp-design-quiz",
          title: "Quiz: designing a test",
          kind: "quiz",
          durationSec: 420,
          passScore: 70,
          maxAttempts: 0,
          questions: [
            {
              prompt: "What should you decide before the test starts?",
              kind: "single",
              options: [
                { id: "a", text: "Which metric will decide the outcome, once the data shows which looks best" },
                { id: "b", text: "One primary metric, defined in advance" },
                { id: "c", text: "Nothing, because exploration is more honest" },
                { id: "d", text: "Only the sample size" },
              ],
              correct: ["b"],
              explanation:
                "Choosing the winning metric after seeing results makes false positives very likely. Define one primary metric, its guardrails and the decision rule before launch.",
            },
            {
              prompt: "A p-value of 0.02 means there is a 98% probability that the variant is better than control.",
              kind: "true_false",
              options: [
                { id: "true", text: "True" },
                { id: "false", text: "False" },
              ],
              correct: ["false"],
              explanation:
                "The p-value is the probability of data at least this extreme if there were truly no difference. It is not the probability that the variant is better.",
            },
            {
              prompt:
                "Baseline conversion is 10%, you want to detect +1 percentage point with 80% power at α = 0.05. About how many users per variant do you need?",
              kind: "single",
              options: [
                { id: "a", text: "About 150" },
                { id: "b", text: "About 1,500" },
                { id: "c", text: "About 14,500" },
                { id: "d", text: "About 145,000" },
              ],
              correct: ["c"],
              explanation:
                "Using n ≈ 16 × p × (1 − p) / δ² gives 16 × 0.09 / 0.0001 = 14,400, and an exact calculation gives about 14,700.",
            },
            {
              prompt:
                "A new feature changes a shared team workspace, so every member of a team sees the same page. What should you randomise by?",
              kind: "single",
              options: [
                { id: "a", text: "Individual user" },
                { id: "b", text: "Team (account)" },
                { id: "c", text: "Page view" },
                { id: "d", text: "Browser" },
              ],
              correct: ["b"],
              explanation:
                "Randomise where the experience is shared and users interact. Randomising by user would give colleagues different versions and contaminate both groups.",
            },
            {
              prompt: "Which are good guardrail metrics for a checkout test? Select all that apply.",
              kind: "multi",
              options: [
                { id: "a", text: "Page load time" },
                { id: "b", text: "Refund rate" },
                { id: "c", text: "The completed-order rate you are trying to raise" },
                { id: "d", text: "The number of colours used in the design" },
              ],
              correct: ["a", "b"],
              explanation:
                "Guardrails are things you refuse to make worse, such as speed and refunds. The completed-order rate is the primary metric, and design details are not outcomes.",
            },
            {
              prompt: "What is the minimum detectable effect (MDE)?",
              kind: "single",
              options: [
                { id: "a", text: "The smallest change that is statistically significant in your data" },
                { id: "b", text: "The smallest improvement worth detecting, chosen for business reasons before the test" },
                { id: "c", text: "The effect you observed" },
                { id: "d", text: "Half of the baseline rate" },
              ],
              correct: ["b"],
              explanation:
                "The MDE is a planning input. It reflects what change would justify shipping, and it determines how many users you need.",
            },
          ],
        },
      ],
    },
    {
      title: "Running it and reading results",
      lessons: [
        {
          key: "exp-significance-article",
          title: "Significance, p-values and confidence intervals",
          kind: "article",
          durationSec: 480,
          bodyMd: `When the test ends you have two numbers for each variant and a difference between them. The question is whether that difference is more than noise.

## An example result

Control: 1,500 of 15,000 users activated (10.0%). Variant: 1,620 of 15,000 activated (10.8%). The observed lift is **+0.8 percentage points**.

## What a p-value says

A **p-value** is the probability of seeing a difference at least as large as the one you observed *if there were truly no difference* between the variants. For this result a standard two-proportion z-test gives p ≈ 0.02.

Read that carefully. It does **not** mean:

- "There is a 98% chance the variant is better."
- "There is a 2% chance the result is a fluke."
- "The effect is large."

It means that if the variant did nothing, results this extreme would show up about 2 times in 100 experiments. Because 0.02 is below the pre-agreed α of 0.05, we call the result *statistically significant* and reject "no effect".

## Prefer the confidence interval

A 95% **confidence interval** gives a range of effect sizes compatible with the data. Here the interval for the lift is roughly **+0.1 to +1.5 percentage points**.

\`\`\`text
lift = 10.8% − 10.0% = 0.8 pt
standard error ≈ sqrt(0.10×0.90/15000 + 0.108×0.892/15000) ≈ 0.35 pt
95% CI ≈ 0.8 ± 1.96 × 0.35 ≈ [0.1, 1.5] pt
\`\`\`

The interval tells you what the p-value hides: the true effect might be barely above zero. If your MDE was +1 point, this result is significant but **inconclusive** about whether the change reaches the size you needed. Say so.

## Statistical versus practical significance

With enough traffic, a +0.05 point lift can be significant and still not worth shipping. Compare the interval with your MDE and with the cost of the change, not only with zero.

## Rules for honest reading

1. Use the test you planned, with the α you chose before launch.
2. Report the effect size and the interval, not just "significant".
3. A non-significant result means "no evidence of an effect of at least this size", not "no effect".
4. Do not change the primary metric after you see the data.
5. Check the guardrails. A winning primary metric with a failing guardrail is not a win.`,
        },
        {
          key: "exp-pitfalls-article",
          title: "Pitfalls: SRM, peeking, multiple comparisons and novelty",
          kind: "article",
          durationSec: 480,
          bodyMd: `Most invalid experiment results come from the process, not the maths. Five problems account for a large share of them.

## 1. Sample ratio mismatch (SRM)

If you planned a 50/50 split and see 50.9% and 49.1% among 200,000 users, that is **not** bad luck. With that many users the split should land within about 0.2 percentage points of 50/50. A significant gap, checked with a chi-squared test on the counts, is a **sample ratio mismatch**. It means that assignment or logging is broken: a bot filter that only hits one variant, a redirect that drops users, or a crash in the new code before the event fires.

**Rule:** check the split before you look at any metric. If SRM is present, the results are not trustworthy, whatever they say.

## 2. Peeking

Checking results every day and stopping when p < 0.05 turns a 5% false-positive rate into something much higher, because you give noise many chances to look like signal. Either commit to the pre-planned end date, or use a method designed for continuous monitoring (sequential testing) and agree on it in advance.

## 3. Multiple comparisons

Test 20 metrics at α = 0.05 with no real effect and the chance of at least one "significant" result is 1 − 0.95²⁰, about **64%**. The same applies to slicing by many segments. Protect yourself with one primary metric, a short list of pre-registered secondary metrics, and a correction (for example Bonferroni: divide α by the number of tests) or at least honest labelling of anything exploratory.

## 4. Novelty and primacy effects

Users often click a new thing because it is new (novelty), or resist change at first (primacy). The effect fades. For features that change habits, run long enough to see the trend flatten, and check whether the lift is shrinking day by day.

## 5. Interference

If users in the two variants affect each other, as in a marketplace, a shared workspace or a social feed, the groups are not independent. Randomise by the unit at which interference happens, such as the account, the team or the region.

## A pre-readout checklist

1. The split matches the plan (no SRM).
2. The test ran for the planned period, in whole weeks.
3. Only the pre-agreed primary metric decides the outcome.
4. Guardrails are checked.
5. Exploratory findings are labelled as such and become the next hypothesis, not today's decision.`,
        },
        {
          key: "exp-case-study",
          title: "Case study: the onboarding checklist test",
          kind: "video",
          durationSec: 720,
          videoFile: V.dream,
          bodyMd:
            "Priya replays an onboarding checklist experiment from brief to readout. The primary metric moved, but a guardrail on support contacts crept up, and an early peek would have called the test a week too soon. You will see how the team weighed the trade-off and what they shipped.",
        },
        {
          key: "exp-segments",
          title: "Segments: slicing without lying",
          kind: "video",
          durationSec: 480,
          videoFile: V.steel,
          bodyMd:
            "Results often differ between new and returning users, or between mobile and desktop. Priya explains when a segment is a legitimate follow-up and when it is a fishing trip, how to pre-register a small number of segments, and how to report an interesting subgroup result as a hypothesis for the next test.",
        },
      ],
    },
    {
      title: "Making the call",
      lessons: [
        {
          key: "exp-communicate",
          title: "Communicating results to non-specialists",
          kind: "video",
          durationSec: 480,
          videoFile: V.bunny,
          bodyMd:
            "Lead with the decision, then the effect size and its range, then the caveats. Priya shows a one-slide readout template and rewrites a jargon-heavy summary into three sentences a director can act on, including how to say \"we cannot tell\" without sounding evasive.",
        },
        {
          key: "exp-brief",
          title: "Assignment: write the experiment brief",
          kind: "assignment",
          dueAfterDays: 30,
          durationSec: 3300,
          bodyMd: `A meal-kit company, **Larder**, has a seven-step checkout. The product team believes that removing the optional "add a recipe card" step will increase completed orders. About 6,000 customers reach checkout each day, and 38% of them currently complete an order.

### Write a one-page brief with these sections

1. **Hypothesis** in the four-part form.
2. **Primary metric**, defined precisely (numerator, denominator and time window).
3. **Guardrail metrics** with the threshold at which you would stop or reject the change (at least two).
4. **Randomisation unit** and why.
5. **MDE** you chose, with one sentence of business justification.
6. **Sample size and duration**: show the calculation using the rule of thumb, convert it to days, and round to whole weeks.
7. **Decision rule**: what result ships, what rolls back and what is inconclusive.
8. **Risks**: name two ways the result could mislead you (for example SRM or novelty) and how you will check for them.

### Grading (100 points)

- **20:** testable hypothesis and one clear primary metric
- **25:** correct sample size arithmetic and a realistic duration
- **20:** sensible guardrails and unit
- **20:** a decision rule fixed before any data
- **15:** honest risks

Priya reads each brief and replies with comments, usually within three days.`,
        },
        {
          key: "exp-wrap",
          title: "Building an experimentation habit",
          kind: "video",
          durationSec: 300,
          videoFile: V.sintel,
          bodyMd:
            "Priya closes with the habits of teams that learn fast from experiments. Keep a shared log of every test and its decision, and review the inconclusive ones each month. A surprising result earns a replication before it earns a roadmap slot.",
        },
      ],
    },
  ],
};

// ---------------------------------------------------------------- course: Advanced SQL (in review)
const advSqlCourse: SeedCourse = {
  key: "advsql",
  slug: "advanced-sql-window-functions-and-performance",
  title: "Advanced SQL: Window Functions and Query Performance",
  subtitle: "Rank, compare and accumulate across rows, then read a query plan to find out why a report is slow.",
  summary: `Once you can join and aggregate, two skills separate a competent analyst from a trusted one: expressing rankings, running totals and period-over-period changes cleanly with window functions, and diagnosing why a query that worked on a thousand rows crawls on a hundred million.

This course covers window functions in PostgreSQL, from ROW_NUMBER to LAG and moving averages, and then teaches you to read EXPLAIN ANALYZE output, understand when an index helps, and rewrite the queries that quietly defeat one.

It assumes you have completed SQL for Product Analysts or have equivalent experience with joins, GROUP BY and CTEs.`,
  outcomes: [
    "Write window functions with PARTITION BY, ORDER BY and explicit frames",
    "Choose between ROW_NUMBER, RANK and DENSE_RANK for a given tie-handling need",
    "Build running totals, moving averages and period-over-period comparisons with LAG",
    "Read an EXPLAIN ANALYZE plan and identify the node that dominates the runtime",
    "Design a composite or partial index and recognise queries that cannot use it",
  ],
  level: "advanced",
  category: "data",
  instructor: "priya",
  status: "in_review",
  modules: [
    {
      title: "Window functions",
      lessons: [
        {
          key: "advsql-over-video",
          title: "OVER, PARTITION BY and ORDER BY",
          kind: "video",
          durationSec: 600,
          isPreview: true,
          videoFile: V.steel,
          bodyMd:
            "Priya contrasts GROUP BY, which collapses rows, with a window function, which keeps them. Using the events table she numbers each user's events in order, finds each user's first and latest event, and explains what a window frame is before the reading goes deeper.",
        },
        {
          key: "advsql-ranking-article",
          title: "Ranking, running totals and comparing rows",
          kind: "article",
          durationSec: 420,
          bodyMd: `A window function computes a value for each row using a set of related rows, without collapsing them the way \`GROUP BY\` does. The set is defined by an \`OVER\` clause.

\`\`\`sql
SELECT user_id,
       occurred_at,
       ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY occurred_at) AS nth_event
FROM events;
\`\`\`

\`PARTITION BY\` splits the rows into groups, and the \`ORDER BY\` inside \`OVER\` orders the rows within each group. The output has one row for every input row.

## ROW_NUMBER, RANK and DENSE_RANK

All three number rows within a partition. They differ only in how they treat ties. For scores 90, 90 and 80, sorted descending:

| Function | Result for 90, 90, 80 |
|---|---|
| \`ROW_NUMBER()\` | 1, 2, 3 (ties broken arbitrarily) |
| \`RANK()\` | 1, 1, 3 (gap after a tie) |
| \`DENSE_RANK()\` | 1, 1, 2 (no gap) |

## Top N per group

Window functions are evaluated after \`WHERE\`, so you cannot filter on them directly. Wrap the query in a CTE:

\`\`\`sql
WITH ranked AS (
  SELECT user_id, paid_at, amount_cents,
         ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY paid_at DESC) AS rn
  FROM invoices
)
SELECT user_id, paid_at, amount_cents
FROM ranked
WHERE rn <= 3;
\`\`\`

This returns each user's three most recent invoices.

## Running totals and frames

\`\`\`sql
SELECT paid_at::date AS day,
       SUM(amount_cents) AS revenue,
       SUM(SUM(amount_cents)) OVER (ORDER BY paid_at::date) AS cumulative_revenue
FROM invoices
GROUP BY 1
ORDER BY 1;
\`\`\`

When a window has an \`ORDER BY\` and no explicit frame, PostgreSQL uses \`RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW\`, which treats rows with the same sort value as peers and includes them all. If you need a strict row-by-row running total, write \`ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW\`.

## LAG and LEAD

\`LAG\` reads a value from an earlier row in the window and \`LEAD\` from a later one:

\`\`\`sql
SELECT week,
       wau,
       wau - LAG(wau) OVER (ORDER BY week) AS change_vs_prev_week
FROM weekly_active;
\`\`\`

The first row has no predecessor, so \`LAG\` returns NULL there. Pass a default as the third argument, \`LAG(wau, 1, 0)\`, if you prefer zero.

## Moving averages

\`AVG(wau) OVER (ORDER BY week ROWS BETWEEN 3 PRECEDING AND CURRENT ROW)\` averages the current week and the three before it, which smooths out holiday dips without hiding the trend.`,
        },
      ],
    },
    {
      title: "Reading query plans",
      lessons: [
        {
          key: "advsql-explain-video",
          title: "EXPLAIN ANALYZE, node by node",
          kind: "video",
          durationSec: 660,
          videoFile: V.bunny,
          bodyMd:
            "Priya runs EXPLAIN (ANALYZE, BUFFERS) on a slow weekly revenue report and reads it from the innermost node outward. You will learn to compare estimated rows with actual rows, spot a sequential scan on a large table and find the single node that accounts for most of the time.",
        },
        {
          key: "advsql-indexes-article",
          title: "Indexes and when PostgreSQL uses them",
          kind: "article",
          durationSec: 420,
          bodyMd: `A slow query is almost always doing more work than it needs to. \`EXPLAIN\` shows the plan PostgreSQL chose, and \`EXPLAIN (ANALYZE, BUFFERS)\` actually runs the query and reports real timings and pages read. Because ANALYZE executes the statement, wrap data-changing statements in a transaction that you roll back.

\`\`\`sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT count(*)
FROM events
WHERE user_id = 4812
  AND occurred_at >= '2026-03-01';
\`\`\`

## Reading a plan

Read from the innermost, most indented node outward. The nodes you will meet most often:

- **Seq Scan** reads the whole table.
- **Index Scan** walks an index and fetches matching rows.
- **Index Only Scan** answers from the index alone when it holds every needed column.
- **Bitmap Heap Scan** collects matching row locations first and then reads them in physical order, which suits a moderate number of rows.

Compare *estimated* rows with *actual* rows. A large gap usually means stale statistics. Run \`ANALYZE\` on the table and look again.

## B-tree indexes and column order

The default index type is a B-tree. For a composite index, put columns tested with equality first and the range column last:

\`\`\`sql
CREATE INDEX events_user_time_idx ON events (user_id, occurred_at);
\`\`\`

This index serves \`user_id = ? AND occurred_at >= ?\` and \`user_id = ?\` alone. It does not serve a filter on \`occurred_at\` alone efficiently.

## Why your index is ignored

- **A function on the column.** \`WHERE date_trunc('day', occurred_at) = '2026-03-01'\` cannot use a plain index on \`occurred_at\`. Rewrite it as a range, \`occurred_at >= '2026-03-01' AND occurred_at < '2026-03-02'\`, or create an expression index.
- **Low selectivity.** If the filter matches a large share of the table, a sequential scan is cheaper, and the planner is right to choose it.
- **A type mismatch** that forces a cast on the indexed column.
- **A tiny table**, where scanning is faster than any lookup.

## Partial indexes

If most queries filter on the same condition, index only those rows:

\`\`\`sql
CREATE INDEX events_note_created_idx ON events (user_id) WHERE name = 'note_created';
\`\`\`

It is smaller and faster than an index on every event.

## Costs

Every index slows \`INSERT\`, \`UPDATE\` and \`DELETE\` and takes disk space. Add indexes for queries you actually run, and drop unused ones. The view \`pg_stat_user_indexes\` shows how often each is scanned.`,
        },
        {
          key: "advsql-slow-report",
          title: "Assignment: speed up a slow report",
          kind: "assignment",
          durationSec: 3000,
          bodyMd: `A dashboard query takes about 40 seconds on a copy of production with 20 million events and 600,000 invoices. You are given this query:

\`\`\`sql
SELECT date_trunc('week', paid_at) AS week, u.plan, SUM(amount_cents) AS revenue
FROM invoices i
JOIN users u ON u.id = i.user_id
WHERE date_trunc('month', paid_at) = DATE '2026-03-01'
GROUP BY 1, 2
ORDER BY 1, 2;
\`\`\`

### Your task

1. Run \`EXPLAIN (ANALYZE, BUFFERS)\` on it against the course sandbox and paste the plan.
2. Identify the node that takes most of the time and explain in two sentences why PostgreSQL chose it.
3. Rewrite the query so an index on \`paid_at\` can be used.
4. Create the index you recommend and paste the new plan.
5. Report the before and after timings, and name one downside of the index you added.

### Grading (100 points)

- **30:** correct diagnosis from the plan
- **30:** a rewrite that returns identical results and is index-friendly
- **20:** an appropriate index, with column order justified
- **20:** clear before and after evidence and an honest trade-off`,
        },
      ],
    },
  ],
};

// ---------------------------------------------------------------- course: Pricing and Scoping Freelance Design Work (draft)
const freelanceCourse: SeedCourse = {
  key: "freelance",
  slug: "pricing-and-scoping-freelance-design-work",
  title: "Pricing and Scoping Freelance Design Work",
  subtitle: "Write scopes that prevent surprises and set rates you can live on.",
  summary: `Most freelance design projects go wrong before the first sketch: the scope was vague, the price was a guess, and nobody wrote down what happens when the client wants more. This course gives independent designers a simple way to scope, estimate and price work so that both sides know what they are agreeing to.

You will practise writing a one-page scope, estimating by task with a realistic buffer, choosing between hourly, fixed and value-based pricing, and presenting a proposal with confidence.

This course is still being written and will be submitted for review once all modules have recorded lessons.`,
  outcomes: [
    "Write a scope with deliverables, exclusions, assumptions and a change process",
    "Estimate a project by task and add an honest buffer",
    "Calculate a sustainable hourly or day rate from income goals and billable time",
    "Choose between hourly, fixed and value-based pricing for a given project",
  ],
  level: "intermediate",
  category: "business",
  instructor: "mateo",
  status: "draft",
  modules: [
    {
      title: "Scoping the work",
      lessons: [
        {
          key: "freelance-scope-video",
          title: "Why scope creep is a writing problem",
          kind: "video",
          durationSec: 540,
          isPreview: true,
          videoFile: V.dream,
          bodyMd:
            "Mateo tells the story of a three-screen website project that grew into a twelve-screen product, and traces each extra screen back to a sentence that was never written down. He introduces the one-page scope you will draft in this module.",
        },
        {
          key: "freelance-scope-article",
          title: "Writing a scope that prevents scope creep",
          kind: "article",
          durationSec: 420,
          bodyMd: `Scope creep rarely starts as a dispute. It starts as an unwritten assumption: you imagined three screens and the client imagined a whole app. A written scope turns assumptions into agreements before any design work begins.

## What a scope document contains

1. **Objective.** The business problem in one sentence, for example "help first-time visitors book a tour in under two minutes".
2. **Deliverables.** Each one named, with its format and quantity.
3. **Out of scope.** What you are explicitly not doing. This is the most valuable section and the one most often skipped.
4. **Assumptions.** What you depend on, such as copy, photography, brand guidelines or access to users.
5. **Revision rounds.** How many, and what counts as a round.
6. **Timeline and dependencies.** Dates, and what happens to them if the client's feedback is late.
7. **Acceptance criteria.** How you will both know a deliverable is done.
8. **Change process.** What happens when the client asks for something new.

## An example

> **Deliverables:** responsive designs for five screens of the booking flow (search, results, details, checkout, confirmation) in Figma, at desktop and mobile widths. Two rounds of consolidated revisions. One handoff file with annotated specifications.
>
> **Out of scope:** brand identity, illustration, user research, front-end code.
>
> **Assumption:** the client supplies final copy and photography by 12 May.

## Define a revision round

A round is one consolidated set of feedback from a single point of contact, returned within five working days. Without that definition, a "round" can become a stream of messages from six stakeholders over six weeks.

## Describe deliverables, not hours

A client cannot verify hours, but they can check whether five screens arrived. Deliverable-based scopes also protect you when you work faster than expected.

## Make change easy and visible

Anything outside the scope is written up as a change request, with its estimated cost and timeline impact, before work begins. Say "yes, and here is what it costs" rather than a flat "no". Most clients accept a clear trade-off.

## Review it together

Read the scope aloud on a call and ask the client to point to anything they expected that is not there. A scope document is not a contract by itself, so pair it with a written agreement that a lawyer in your jurisdiction has reviewed.`,
        },
      ],
    },
    {
      title: "Pricing the work",
      lessons: [
        {
          key: "freelance-pricing-article",
          title: "Hourly, fixed and value-based pricing",
          kind: "article",
          durationSec: 420,
          bodyMd: `Pricing is a decision about risk as much as money. Each model puts the risk of a bad estimate on a different person.

## Start with a sustainable rate

Work backwards from what you need to earn. Suppose you want a take-home equivalent of 90,000 and your annual costs for software, equipment, insurance and taxes you set aside come to 12,000. You need to bill 102,000 in a year.

Now count billable time honestly. If you work 46 weeks and about 30 hours a week are billable (the rest goes to sales, admin, learning and unpaid revisions), that is 1,380 billable hours.

\`\`\`text
102,000 / 1,380 = about 74 per hour
\`\`\`

The figures are examples, and your own will differ, but the shape of the calculation does not. Most new freelancers forget the non-billable half of their time and set a rate that is too low.

## Hourly

You are paid for time worked. It is simple and fair when the scope is unclear, because the client carries the risk of overruns. The downside is that it rewards slowness, and it makes the client watch the clock rather than the outcome.

## Fixed price

You quote a price for defined deliverables. The client gets certainty, and you keep the upside of working efficiently. You also carry the risk of underestimating, which is why a written scope and a change process matter. Estimate by task, add a buffer of 15 to 30 percent depending on how unknown the work is, and state the assumptions the price depends on.

## Value-based

You price against the value of the result to the client, not the effort. If a redesigned checkout could plausibly add 200,000 in annual revenue, a fee of 20,000 is easy to justify even if it takes you 100 hours. It works best when the outcome is measurable and you can talk to the person who owns the budget. It is hardest for early-career designers who cannot yet show similar results.

## Terms that protect you

Ask for a deposit before starting, often a third to a half of the fee. Split the rest at milestones, and state payment terms such as net 14 days. Say what happens if the project pauses for more than a few weeks.

## Choosing a model

Use hourly for ambiguous or ongoing work, fixed price for well-defined projects, and value-based pricing when you can show a clear business result.`,
        },
        {
          key: "freelance-proposal",
          title: "Assignment: draft a one-page proposal",
          kind: "assignment",
          durationSec: 2400,
          bodyMd: `A local bakery chain wants a redesigned online ordering flow: choose a shop, pick items, schedule a pickup time and pay. They have photography and copy ready, an existing brand, and a launch date in ten weeks. They have not set a budget.

### Write a one-page proposal that includes

1. **Objective** in one sentence.
2. **Deliverables**, with quantities and formats.
3. **Out of scope**, at least three items.
4. **Assumptions**, at least three, including what the client must supply and by when.
5. **Timeline** in weeks with the client's feedback windows marked.
6. **Price** using the model you think fits best, with the calculation or task estimate shown and the buffer you added.
7. **Change process** in two sentences.

### Grading (100 points)

- **30:** deliverables and exclusions are specific enough to settle a dispute
- **25:** the price follows from a visible estimate
- **20:** assumptions and dependencies are realistic
- **15:** a clear, fair change process
- **10:** tone suitable for a client reading it`,
        },
      ],
    },
  ],
};

// ---------------------------------------------------------------- course: Modern JavaScript Essentials (archived)
const jsCourse: SeedCourse = {
  key: "js",
  slug: "modern-javascript-essentials",
  title: "Modern JavaScript Essentials",
  subtitle: "Scope, values, equality and asynchronous code in current JavaScript.",
  summary: `This course introduces the parts of JavaScript you need before you can read or write any modern front-end or Node.js code: how variables and scope work, what values and equality really mean, and how asynchronous code is written with promises and async/await.

Lessons are short and example-led, and each module ends with practice you can run in the browser console.

This course has been archived. It is no longer offered to new learners, but people who enrolled earlier keep their access and certificates.`,
  outcomes: [
    "Declare variables with let and const and predict how scope affects them",
    "Compare values with strict equality and avoid common coercion bugs",
    "Write asynchronous code with promises and async/await, including error handling",
    "Explain why fetch does not reject on HTTP error statuses",
  ],
  level: "beginner",
  category: "web-development",
  instructor: "elena",
  status: "archived",
  reviewNote:
    "Superseded by TypeScript from the Ground Up, which teaches the same language fundamentals (values, scope and asynchronous code) with static types from the first lesson. Archived so new learners are not split across two overlapping courses. Enrolled learners keep access and their certificates remain valid.",
  modules: [
    {
      title: "Language basics",
      lessons: [
        {
          key: "js-scope-video",
          title: "Variables and scope",
          kind: "video",
          durationSec: 540,
          isPreview: true,
          videoFile: V.bunny,
          bodyMd:
            "Elena explains let, const and var side by side, shows how block scope and the temporal dead zone behave, and demonstrates why const protects the binding but not the contents of an object. She finishes with a classic loop-and-closure bug and its fix.",
        },
        {
          key: "js-values-article",
          title: "Values, types and equality",
          kind: "article",
          durationSec: 420,
          bodyMd: `JavaScript decides how to treat a value at the moment your code runs, so it helps to know exactly what values exist and how they compare.

## let, const and var

Use \`const\` by default and \`let\` when you need to reassign. Both are block-scoped. \`var\` is function-scoped and hoisted, which produces surprises:

\`\`\`js
for (var i = 0; i < 3; i++) {}
console.log(i); // 3, because var leaks out of the loop

for (let j = 0; j < 3; j++) {}
console.log(j); // ReferenceError: j is not defined
\`\`\`

Note that \`const\` stops you rebinding the name, not mutating the value: \`const list = []; list.push(1);\` is fine.

## The types

Seven primitives (string, number, bigint, boolean, undefined, symbol and null) and one structured type, object, which includes arrays and functions. \`typeof\` reports the type as a string, with two famous quirks: \`typeof null\` is \`"object"\`, and \`typeof []\` is also \`"object"\`. Use \`Array.isArray(x)\` for arrays.

## Strict equality

\`===\` compares without converting types. \`==\` converts first, with rules few people remember:

\`\`\`js
0 == ""         // true
"1" == 1        // true
null == undefined // true
[] == false     // true
\`\`\`

Always use \`===\`. The only common exception is \`x == null\`, which deliberately matches both \`null\` and \`undefined\`.

## Truthy and falsy

In a condition, these values are falsy: \`false\`, \`0\`, \`-0\`, \`0n\`, \`""\`, \`null\`, \`undefined\` and \`NaN\`. Everything else is truthy, including \`"0"\`, \`[]\` and \`{}\`. That is why \`if (count)\` is a bug when \`0\` is a valid count. Write \`if (count !== undefined)\` instead.

## Numbers are floating point

\`0.1 + 0.2\` is \`0.30000000000000004\`. For money, store integer cents. \`NaN\` is the only value not equal to itself, so use \`Number.isNaN(x)\` to test for it.

## Practice

Predict the result of \`"5" + 1\`, \`"5" - 1\` and \`[] + {}\` before running them in the console. The first operator concatenates, while the second converts to numbers, and the pattern explains many bugs.`,
        },
      ],
    },
    {
      title: "Asynchronous code",
      lessons: [
        {
          key: "js-promises-article",
          title: "Promises and async/await",
          kind: "article",
          durationSec: 480,
          bodyMd: `Browsers and servers wait for things: the network, the disk, a timer. JavaScript does not block while it waits. It schedules a callback and keeps running, and a **promise** is the object that represents the eventual result.

## Promise states

A promise is *pending* until it settles, and then it is either *fulfilled* with a value or *rejected* with a reason. Once settled it never changes.

\`\`\`js
fetch("/api/courses")
  .then(response => response.json())
  .then(courses => console.log(courses.length))
  .catch(error => console.error("Request failed", error));
\`\`\`

Each \`.then\` returns a new promise, so steps chain, and one \`.catch\` at the end handles a rejection from any step.

## async and await

\`async/await\` is syntax over promises that reads top to bottom:

\`\`\`js
async function loadCourses() {
  try {
    const response = await fetch("/api/courses");
    if (!response.ok) {
      throw new Error("Server returned " + response.status);
    }
    return await response.json();
  } catch (error) {
    console.error("Could not load courses", error);
    return [];
  }
}
\`\`\`

An \`async\` function always returns a promise. \`await\` pauses that function, not the whole program, until the promise settles. It is valid only inside an \`async\` function or at the top level of a module.

## fetch does not reject on 404

This catches almost everyone once. \`fetch\` rejects only when the request itself fails, such as a network error. A 404 or 500 response *resolves* normally, so you must check \`response.ok\` yourself, as above.

## Running things in parallel

Awaiting in a loop runs requests one after another. If they are independent, start them together:

\`\`\`js
const [courses, user] = await Promise.all([
  fetch("/api/courses").then(r => r.json()),
  fetch("/api/me").then(r => r.json()),
]);
\`\`\`

\`Promise.all\` rejects as soon as any input rejects. Use \`Promise.allSettled\` when you want every outcome, whether it succeeded or failed.

## Unhandled rejections

A rejected promise with no handler is reported as an unhandled rejection, and in Node.js it can terminate the process. Always \`await\` inside \`try/catch\`, or attach \`.catch\`.`,
        },
        {
          key: "js-async-quiz",
          title: "Quiz: asynchronous JavaScript",
          kind: "quiz",
          durationSec: 360,
          passScore: 70,
          maxAttempts: 0,
          questions: [
            {
              prompt: "In which situation does a fetch() promise reject?",
              kind: "single",
              options: [
                { id: "a", text: "The server responds with 404 Not Found" },
                { id: "b", text: "The server responds with 500 Internal Server Error" },
                { id: "c", text: "The network request fails, for example because the device is offline" },
                { id: "d", text: "The response body is empty" },
              ],
              correct: ["c"],
              explanation:
                "fetch rejects only when the request cannot complete. HTTP error statuses still resolve, so check response.ok.",
            },
            {
              prompt: "What does an async function always return?",
              kind: "single",
              options: [
                { id: "a", text: "The value in its return statement" },
                { id: "b", text: "undefined" },
                { id: "c", text: "A promise" },
                { id: "d", text: "A callback" },
              ],
              correct: ["c"],
              explanation:
                "Even if you return a plain value, an async function wraps it in a promise, and a thrown error becomes a rejection.",
            },
            {
              prompt: "The await keyword can be used inside any regular, non-async function.",
              kind: "true_false",
              options: [
                { id: "true", text: "True" },
                { id: "false", text: "False" },
              ],
              correct: ["false"],
              explanation:
                "await is valid only in async functions and at the top level of modules. In a regular function it is a syntax error.",
            },
            {
              prompt: "When does Promise.all reject?",
              kind: "single",
              options: [
                { id: "a", text: "Only when every input promise rejects" },
                { id: "b", text: "As soon as any one input promise rejects" },
                { id: "c", text: "Never, it always resolves with an array of results" },
                { id: "d", text: "After all promises settle, if at least one rejected" },
              ],
              correct: ["b"],
              explanation:
                "Promise.all fails fast on the first rejection. Promise.allSettled waits for all of them and reports each outcome.",
            },
            {
              prompt: "Which are valid states of a promise? Select all that apply.",
              kind: "multi",
              options: [
                { id: "a", text: "Pending" },
                { id: "b", text: "Fulfilled" },
                { id: "c", text: "Rejected" },
                { id: "d", text: "Cancelled" },
              ],
              correct: ["a", "b", "c"],
              explanation:
                "A promise starts pending and settles as fulfilled or rejected. Promises have no built-in cancelled state, although you can cancel a fetch with an AbortController.",
            },
          ],
        },
      ],
    },
  ],
};

export const courses: SeedCourse[] = [
  sqlCourse,
  a11yCourse,
  tsCourse,
  docsCourse,
  expCourse,
  advSqlCourse,
  freelanceCourse,
  jsCourse,
  dsaCourse,
  systemDesignCourse,
];

// ---------------------------------------------------------------- enrollments
export const enrollments: SeedEnrollment[] = [
  // SQL for Product Analysts (15 lessons; assignment is lesson 14) - the most popular course
  { user: "amara", course: "sql", completedLessons: "all" },
  { user: "kenji", course: "sql", completedLessons: 14 },
  { user: "fatima", course: "sql", completedLessons: 11, lastPositionSec: 118 },
  { user: "lars", course: "sql", completedLessons: 12, lastPositionSec: 305 },
  { user: "sofia", course: "sql", completedLessons: 9, lastPositionSec: 212 },
  { user: "tendai", course: "sql", completedLessons: 7 },
  { user: "zainab", course: "sql", completedLessons: 5, lastPositionSec: 90 },
  { user: "arjun", course: "sql", completedLessons: 4 },
  { user: "alexandra", course: "sql", completedLessons: 2, lastPositionSec: 47 },
  { user: "minh", course: "sql", completedLessons: 0 },

  // TypeScript from the Ground Up (15 lessons; assignment is lesson 14)
  { user: "lars", course: "ts", completedLessons: "all" },
  { user: "sofia", course: "ts", completedLessons: 14 },
  { user: "arjun", course: "ts", completedLessons: 10 },
  { user: "alexandra", course: "ts", completedLessons: 8 },
  { user: "fatima", course: "ts", completedLessons: 5 },
  { user: "minh", course: "ts", completedLessons: 3, lastPositionSec: 77 },
  { user: "chiara", course: "ts", completedLessons: 2, lastPositionSec: 200 },
  { user: "tendai", course: "ts", completedLessons: 0 },

  // Accessible Interface Design (15 lessons; assignment is lesson 14)
  { user: "fatima", course: "a11y", completedLessons: "all" },
  { user: "minh", course: "a11y", completedLessons: 14 },
  { user: "chiara", course: "a11y", completedLessons: 9, lastPositionSec: 260 },
  { user: "amara", course: "a11y", completedLessons: 4, lastPositionSec: 31 },
  { user: "kenji", course: "a11y", completedLessons: 1 },

  // Writing Clear Technical Docs (13 lessons; assignment is lesson 12)
  { user: "chiara", course: "docs", completedLessons: "all" },
  { user: "tendai", course: "docs", completedLessons: 12 },
  { user: "alexandra", course: "docs", completedLessons: 6 },
  { user: "lars", course: "docs", completedLessons: 3 },

  // Experimentation for Product Teams (14 lessons; assignment is lesson 13)
  { user: "arjun", course: "exp", completedLessons: 13 },
  { user: "amara", course: "exp", completedLessons: 8 },
  { user: "fatima", course: "exp", completedLessons: 3 },

  // Modern JavaScript Essentials (archived, 4 lessons)
  { user: "kenji", course: "js", completedLessons: "all" },
  { user: "sofia", course: "js", completedLessons: 2 },

  // DSA from Scratch to Advanced (kept last: the enrollment's index sets its date and quiz scores)
  { user: "lars", course: "dsa", completedLessons: 31 },
  { user: "kenji", course: "dsa", completedLessons: 18 },
  { user: "amara", course: "dsa", completedLessons: 3 },
  { user: "arjun", course: "dsa", completedLessons: 7 },
  { user: "alexandra", course: "dsa", completedLessons: 1 },
  { user: "lars", course: "system-design", completedLessons: 4 },
  { user: "kenji", course: "system-design", completedLessons: 2 },
];

export const reviews: SeedReview[] = [
  { user: "amara", course: "sql", rating: 5, body: "The funnel module changed how I work. I replaced three spreadsheets with one query in the first week." },
  { user: "kenji", course: "sql", rating: 5, body: "Clear, and every example uses data you would really have. The window functions lesson is the best I've read." },
  { user: "fatima", course: "sql", rating: 4, body: "Moves quickly after the joins. I had to watch that part twice, but the quizzes showed me what I'd missed." },
  { user: "lars", course: "ts", rating: 5, body: "Finally understood narrowing instead of adding casts until it compiled." },
  { user: "arjun", course: "ts", rating: 4, body: "Good pace for someone who doesn't write code every day." },
  { user: "fatima", course: "a11y", rating: 5, body: "I tested our form with a keyboard after the second module and found four problems before lunch." },
  { user: "minh", course: "a11y", rating: 4, body: "" },
  { user: "chiara", course: "docs", rating: 5, body: "Short, practical, and the assignment feedback was specific." },
  { user: "tendai", course: "docs", rating: 4, body: "I use the checklist from the last module every week now." },
  { user: "arjun", course: "exp", rating: 4, body: "I can now ask useful questions about sample size. More examples from small companies would help." },
  { user: "lars", course: "dsa", rating: 5, body: "Watching the pointers move and then writing the same thing yourself works. I solved my first Medium in week three." },
  { user: "kenji", course: "dsa", rating: 5, body: "Being able to run code next to the animation is what makes it stick." },
];

export const questions: SeedThread[] = [
  {
    user: "kenji",
    lesson: "dsa-two-sum",
    title: "Why store the number after checking, not before?",
    body: "If I put the number in the map first, one of the tests fails. I don't see why the order matters.",
    resolved: true,
    replies: [
      { user: "elena", body: "Because the number would then find itself. With [3, 2, 4] and target 6, the first 3 needs another 3. If you have already stored it, you get position 0 twice. Check first, then store." },
      { user: "kenji", body: "That's the test that failed. Thanks, it makes sense now." },
    ],
  },
  {
    user: "arjun",
    lesson: "dsa-two-sum",
    title: "Is the map version always faster?",
    body: "For five numbers both feel instant. When does it start to matter?",
    replies: [{ user: "lars", body: "Try 100,000 numbers. The nested loops take seconds and the map still feels instant. The animation in module 1 shows the same thing." }],
  },
];

export const announcements: SeedAnnouncement[] = [
  {
    course: "dsa",
    title: "How to get the most out of the exercises",
    body: "Watch the animation, close it, and try the exercise for ten minutes before you open a hint.\n\nWhen all tests pass, solve it once more a few days later without looking at your old code. The habit matters more than the speed.",
  },
  { course: "sql", title: "Assignment feedback is back within three days", body: "I grade on Mondays and Thursdays. If your query runs but the numbers look odd, say so in your submission. That's a skill too." },
  {
    course: "system-design",
    title: "How to use this course",
    body: "Watch the cartoon first, then read the article and take the quiz. Leave the design drills for a quiet hour and set a timer. I read every design you hand in and grade it with the table at the end of the task.",
  },
];

// ---------------------------------------------------------------- submissions
// One per enrollment whose completed lessons cover the course's assignment.
export const submissions: SeedSubmission[] = [
  {
    user: "amara",
    lesson: "sql-capstone",
    bodyText: `WITH jan_signups AS (
  SELECT id AS user_id, signed_up_at, plan
  FROM users
  WHERE signed_up_at >= DATE '2026-01-01'
    AND signed_up_at <  DATE '2026-02-01'
),
first_notes AS (
  SELECT user_id, MIN(occurred_at) AS first_note_at
  FROM events
  WHERE name = 'note_created'
  GROUP BY user_id
)
SELECT s.plan,
       COUNT(*) AS signups,
       COUNT(f.user_id) FILTER (
         WHERE f.first_note_at < s.signed_up_at + INTERVAL '7 days'
       ) AS activated,
       ROUND(100.0 * COUNT(f.user_id) FILTER (
         WHERE f.first_note_at < s.signed_up_at + INTERVAL '7 days'
       ) / COUNT(*), 1) AS activation_rate
FROM jan_signups s
LEFT JOIN first_notes f ON f.user_id = s.user_id
GROUP BY s.plan
ORDER BY s.plan;

Note for the PM: Paid plans activate noticeably more often than the free plan, but the paid groups are much smaller, so a handful of users moves their rate by several points. I counted people who never created a note as signups by starting from jan_signups and using a LEFT JOIN. Timestamps are in UTC, so a signup late in the evening in Lagos may fall on a different calendar day than the dashboard shows. Follow-up question: how many of the January signups were invited by a teammate rather than finding us on their own?`,
    grade: 92,
    feedback:
      "Correct grain and denominator: starting from jan_signups and LEFT JOINing first_notes is exactly what I look for, and the half-open date ranges and FILTER clauses are clean. Two things cost points. The activation condition is written twice, so compute it once in a CTE and reuse it. And your caveat names small paid plans without giving their sizes; add the signups column to your summary so the PM can judge for themselves. The invited-versus-organic follow-up is a good one.",
  },
  {
    user: "kenji",
    lesson: "sql-capstone",
    bodyText: `SELECT u.plan,
       COUNT(DISTINCT u.id) AS signups,
       COUNT(DISTINCT e.user_id) AS activated,
       ROUND(100.0 * COUNT(DISTINCT e.user_id) / COUNT(DISTINCT u.id), 1) AS activation_rate
FROM users u
INNER JOIN events e ON e.user_id = u.id
WHERE u.signed_up_at >= '2026-01-01'
  AND u.signed_up_at < '2026-02-01'
  AND e.name = 'note_created'
  AND e.occurred_at < u.signed_up_at + INTERVAL '7 days'
GROUP BY u.plan;

Summary: Most January signups create a note in their first week, and the Pro plan is highest. Caveat: I am not sure whether timezones matter here. Follow-up: does the number change if we count any event rather than only note_created?`,
  },
  {
    user: "lars",
    lesson: "ts-api-client",
    bodyText: `type Level = "beginner" | "intermediate" | "advanced";
type Course = { id: string; title: string; level: Level; durationMin: number };
type CoursePage = { items: Course[]; nextPage: number | null };
type Result<T> = { ok: true; data: T } | { ok: false; error: string };

const levels: readonly string[] = ["beginner", "intermediate", "advanced"];

function isLevel(value: unknown): value is Level {
  return typeof value === "string" && levels.includes(value);
}

function isCourse(value: unknown): value is Course {
  return (
    typeof value === "object" && value !== null &&
    "id" in value && typeof value.id === "string" &&
    "title" in value && typeof value.title === "string" &&
    "level" in value && isLevel(value.level) &&
    "durationMin" in value && typeof value.durationMin === "number"
  );
}

function isCoursePage(value: unknown): value is CoursePage {
  return (
    typeof value === "object" && value !== null &&
    "items" in value && Array.isArray(value.items) && value.items.every(isCourse) &&
    "nextPage" in value && (value.nextPage === null || typeof value.nextPage === "number")
  );
}

async function fetchCourses(page: number): Promise<Result<CoursePage>> {
  try {
    const res = await fetch("/api/courses?page=" + page);
    if (!res.ok) return { ok: false, error: "HTTP " + res.status };
    const body: unknown = await res.json();
    return isCoursePage(body)
      ? { ok: true, data: body }
      : { ok: false, error: "Unexpected response shape" };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Network error" };
  }
}

function groupBy<T, K extends string>(items: T[], key: (item: T) => K): Partial<Record<K, T[]>> {
  const out: Partial<Record<K, T[]>> = {};
  for (const item of items) {
    const k = key(item);
    const list = out[k] ?? [];
    list.push(item);
    out[k] = list;
  }
  return out;
}

Reflection: My first isCourse read value.level without checking "level" in value, and the compiler refused because value was only known to be an object. That made me realise the API could simply omit the field, which my original version would have crashed on at runtime.`,
    grade: 88,
    feedback:
      "Strong work: Result is a proper discriminated union, the guard validates every field including the three literal levels, and there is no any and no as anywhere. groupBy correctly returns a Partial, since not every level will have courses. Points lost for two things: fetchCourses catches errors from res.json() and the network under one message, which makes bad JSON look like a connectivity problem, and the guard for nextPage allows NaN and fractions, so consider Number.isInteger. Nice reflection paragraph.",
  },
  {
    user: "sofia",
    lesson: "ts-api-client",
    bodyText: `type Level = "beginner" | "intermediate" | "advanced";
interface Course { id: string; title: string; level: Level; durationMin: number }
interface CoursePage { items: Course[]; nextPage: number | null }
type Result<T> = { ok: true; data: T } | { ok: false; error: string };

function isCoursePage(v: unknown): v is CoursePage {
  return typeof v === "object" && v !== null && Array.isArray((v as CoursePage).items);
}

async function fetchCourses(page: number): Promise<Result<CoursePage>> {
  const res = await fetch("/api/courses?page=" + page);
  if (res.status !== 200) return { ok: false, error: "Status " + res.status };
  const data = (await res.json()) as CoursePage;
  return { ok: true, data };
}

function groupBy<T, K extends string>(items: T[], key: (item: T) => K): Record<K, T[]> {
  const out = {} as Record<K, T[]>;
  items.forEach(i => { (out[key(i)] ||= []).push(i); });
  return out;
}

Reflection: TypeScript stopped me from returning the string error where a CoursePage was expected, which was easy to miss when I had two return paths.`,
    grade: 76,
    feedback:
      "Your types and the Result union are accurate, and groupBy compiles and works. The main problem is step 4: you asserted res.json() as CoursePage, which is exactly what the brief ruled out, and isCoursePage is defined but never called. isCoursePage also only checks that items is an array, so it would accept items containing numbers. Finally, the Record return type of groupBy claims every level key exists; Partial<Record<K, T[]>> is the honest type. Rework the guard to check each field and call it before returning ok: true.",
  },
  {
    user: "fatima",
    lesson: "a11y-audit",
    bodyText: `Screen audited: the "Update your address" step of a public-sector benefits form (mobile and desktop).

Findings
1. Contrast, field hints: grey #8A8A8A on white measures 3.5:1. Criterion 1.4.3. Serious. Fix: darken to #595959 (7:1).
2. Contrast, input border: #CFCFCF on white is 1.6:1; the field edge is nearly invisible. Criterion 1.4.11. Serious. Fix: #767676 border, 1px, or a 2px #595959 border.
3. Contrast, primary button: white on #2E6BD1 is 5.1:1. Passes. Icon in the "help" link is #9AB, 2.4:1, fails 1.4.11. Minor. Fix: reuse the link colour.
4. Colour alone: invalid fields only turn the label red; no text. Criterion 1.4.1 and 3.3.1. Blocker. Fix: add "Enter a postcode like SW1A 1AA" beneath the field with an error icon, and mark aria-invalid.
5. Keyboard: tab order jumps from the postcode field to the footer, skipping "Find my address". The button is a div with a click handler. Criterion 2.1.1. Blocker. Fix: use a button element.
6. Focus visibility: the default outline is removed on inputs (outline: none) and the replacement is a 1px #DDD shadow. Criterion 2.4.7. Serious. Fix: 3px #1B4DB1 outline with 2px offset.
7. Structure: two h1 elements and no main landmark. Criterion 1.3.1. Minor. Fix: one h1, wrap content in main.
8. Forms: labels are placeholders and disappear on typing. Criterion 3.3.2. Serious. Fix: persistent labels above fields.
9. Zoom: at 200% the sticky header covers 40% of the viewport and hides the focused field. Criterion 2.4.11. Serious. Fix: make the header non-sticky at narrow widths.

Fix first: items 5, 4 and 8, because together they stop a keyboard or screen reader user from finishing the form at all. Then 6 and 2, which are quick token changes.`,
    grade: 95,
    feedback:
      "Excellent audit. Measurements are accurate, each finding has the right criterion and a fix a developer can implement without asking you a question, and your priority order is exactly right: you put the issues that block completion ahead of the cosmetic ones. One small correction: the sticky-header problem is criterion 2.4.11 only if the field is entirely hidden, so say what you observed when it is partly covered. Also, 8 could be marked a blocker for screen reader users if the placeholders are not exposed as accessible names.",
  },
  {
    user: "minh",
    lesson: "a11y-audit",
    bodyText: `Screen: the signup page of a note-taking app I use.

Contrast: body text #333 on white is 12.6:1, fine. Placeholder text #AAAAAA on white is 2.3:1, fails. The grey sign-up button label is white on #7FA7E8, about 2.4:1, fails.

Keyboard: I could reach every field and the button in a sensible order. The focus ring is a thin blue line that is hard to see on the blue button.

Structure: there is one h1 and no landmarks that I could find.

Forms: the email field has a visible label but the password field uses only a placeholder.

Zoom: at 200% the layout stays usable. At 320px wide the terms checkbox text overflows to the right.

Fixes: darken the placeholder and button, add a visible label to password, add a main landmark, and wrap the checkbox text.

I would fix the password label first.`,
  },
  {
    user: "chiara",
    lesson: "docs-rewrite-assignment",
    bodyText: `# How to create and rotate an API key with pocket-cli

This guide shows how to create an API key and replace it without interrupting your pipelines.

## Before you begin

- pocket-cli 2.4 or later. Check with: pocket --version
- The Key Manager role on your pocket account. Ask an admin if you are unsure.

## Steps

1. Sign in: pocket login
   You should see: Signed in as ana@example.com
2. Create the new key: pocket keys create --name ci-2026-03
   You should see: Key created: pk_live_ab12... Copy it now, because it is shown only once.
3. Add the key to your CI secrets as POCKET_KEY.
4. Re-run your latest pipeline and confirm it passes.
5. Delete the old key: pocket keys delete ci-2025-09

## Verify

Run pocket whoami. The output should show the name of the new key.

## Troubleshooting

Symptom: Error: permission denied
Cause: your role cannot manage keys.
Fix: ask an admin to grant you the Key Manager role, then repeat step 2.

## Options for pocket keys create

| Option | Default | What it does |
|---|---|---|
| --name | none (required) | Label shown in the key list |
| --expires | 90d | How long before the key stops working |
| --scope | read | Permission level: read or write |

Reflection: The biggest edits were removing filler such as "simply" and "easily" and turning the passive sentences into commands. I deliberately left out explanation: why keys expire and how they are signed belong on a separate page that this guide can link to.`,
    grade: 90,
    feedback:
      "This is publishable with light edits. The structure matches the skeleton, every step is one action, and the expected output after steps 1 and 2 removes the usual guesswork. I especially like that you told readers the key is shown only once at the exact moment it matters. To reach 100: step 4 needs an expected result (what does a passing pipeline show?), the --scope row should say what happens if you omit it for a write operation, and the reflection could name the reference table as a second kind you included, since it is reference content inside a how-to.",
  },
  {
    user: "tendai",
    lesson: "docs-rewrite-assignment",
    bodyText: `How to create and rotate an API key with pocket-cli

This guide is about how you can make an API key and then rotate it so that it is changed.

Prerequisites: you need pocket-cli and permission.

Steps:
1. Make a key by running pocket keys create --name mykey and it will be created for you.
2. The key should be copied and put in your CI settings.
3. Next the old key can be deleted with pocket keys delete oldkey.
4. Check that it worked.

If you get an error you should check your permissions.

Options: --name sets the name, --expires sets when it expires (default is 90 days), --scope sets the scope (default read).

I kept the steps short. I did not include explanation about how keys work.`,
  },
  {
    user: "arjun",
    lesson: "exp-brief",
    bodyText: `Experiment brief: remove the optional "add a recipe card" checkout step

Hypothesis: If we remove the optional recipe-card step for all customers who reach checkout, then the checkout completion rate will rise by at least 1.5 percentage points, because every extra step gives people another place to abandon.

Primary metric: completed orders divided by customers who start checkout, counted per customer within 24 hours of first entering checkout. Baseline 38%.

Guardrails: (1) average order value must not fall by more than 3% (the recipe card sometimes prompts add-ons); (2) refund and cancellation rate within 7 days must not rise by more than 0.5 points; (3) checkout page load time p95 must stay under 2.5 seconds.

Unit: customer (logged-in or device ID for guests), since each customer sees the flow independently and households rarely share accounts.

MDE: 1.5 points. Below that, the engineering cost of maintaining a second flow is not justified.

Sample size: n = 16 x 0.38 x 0.62 / 0.015^2 = 16 x 0.2356 / 0.000225 = about 16,750 per variant, so 33,500 customers in total. At 6,000 a day that is about 5.6 days. I will run 14 days to cover two full weekly cycles and to see whether any effect fades.

Decision rule: ship if the primary rises and the interval excludes zero with no guardrail breached. Roll back if a guardrail breaches. Otherwise inconclusive: keep the old flow.

Risks: sample ratio mismatch if returning customers are bucketed inconsistently, which I will check with a chi-squared test before reading results; novelty effect, which I will check by comparing week one with week two.`,
    grade: 84,
    feedback:
      "A clear, well-organised brief, and your sample size arithmetic is correct: 16,750 per variant, about 5.6 days, rounded to two whole weeks. You also fixed the decision rule before the data, which is the discipline I most want to see. Points lost: the MDE justification is a judgement with no numbers, so add the average order value and show what 1.5 points is worth per month; your first guardrail has no baseline, so we cannot tell whether 3% is meaningful; and \"interval excludes zero\" should say which interval (95%) and whether it must also exceed the MDE.",
  },
];

// ---------------------------------------------------------------- notes
export const notes: SeedNote[] = [
  {
    user: "amara",
    lesson: "sql-joins-video",
    body: "LEFT JOIN keeps every row from the left table. To find users with no invoices: LEFT JOIN, then WHERE i.id IS NULL. Check the row count against users first.",
    positionSec: 156,
  },
  {
    user: "amara",
    lesson: "sql-fanout",
    body: "Revenue doubled because the parent amount repeated once per child row. Fix: aggregate invoices to one row per user BEFORE joining. Use this on the depot-level report.",
    positionSec: 203,
  },
  {
    user: "kenji",
    lesson: "sql-wau",
    body: "date_trunc('week') starts on Monday in Postgres. Check what our warehouse does before comparing with the dashboard. Also drop the current incomplete week.",
    positionSec: 388,
  },
  {
    user: "sofia",
    lesson: "sql-tables-article",
    body: "Grain = what one row represents. Say 'one row of this result is one ___' before every query. Also: IS NULL, never = NULL.",
  },
  {
    user: "lars",
    lesson: "ts-unions",
    body: "Literal unions instead of enums: type Status = 'draft' | 'published'. Typos are caught at the call site and nothing extra is emitted.",
    positionSec: 118,
  },
  {
    user: "lars",
    lesson: "ts-narrowing-article",
    body: "typeof null === 'object' so check !== null as well. Discriminated union plus a never default makes the compiler flag every switch I forget to update.",
  },
  {
    user: "minh",
    lesson: "ts-welcome",
    body: "Types are erased at runtime. So the compiler can't protect against bad API data. Need to validate at the boundary (come back to this).",
    positionSec: 33,
  },
  {
    user: "alexandra",
    lesson: "ts-primitives-article",
    body: "const infers the literal type ('beginner'), let widens to string. Annotate function parameters, let inference do the rest. Avoid any, use unknown.",
  },
  {
    user: "fatima",
    lesson: "a11y-contrast-article",
    body: "Body text 4.5:1, large text 3:1, UI components and icons 3:1. #767676 is the lightest neutral grey that passes on white. Record approved PAIRS in tokens.",
  },
  {
    user: "chiara",
    lesson: "docs-four-kinds-article",
    body: "Tutorial = learning, how-to = a goal, reference = facts, explanation = why. Our onboarding page mixes all four. Split it and link between the pieces.",
  },
  {
    user: "arjun",
    lesson: "exp-significance-article",
    body: "p-value is NOT the probability the variant is better. +0.8pt with CI [0.1, 1.5] is significant but could be tiny. Compare the interval to the MDE.",
  },
  {
    user: "tendai",
    lesson: "docs-reference",
    body: "Reference template: synopsis, arguments, options table, exit codes, examples, related commands. Same order on every page so people can scan.",
    positionSec: 305,
  },
];

// ---------------------------------------------------------------- applications
export const applications: SeedApplication[] = [
  {
    user: "chiara",
    headline: "Documentation lead and content designer with 8 years in fintech and open source",
    expertise:
      "I lead documentation for a payments platform in Milan, where I run a team of three writers and review every API reference and onboarding guide before release. Before that I spent four years as a technical writer on open-source developer tools. I would like to teach practical content design: writing interface text and error messages, structuring help centres around tasks, and running content reviews with engineers. I have run internal workshops on plain language for about 80 colleagues and mentored two engineers into documentation roles.",
    sampleUrl: "https://example.com/portfolio/chiara-bellini",
  },
];
