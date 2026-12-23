import type { SeedCourse } from "../../seed-data";
import { caseStudies } from "./case-studies";
import { foundations } from "./foundations";

export const systemDesignCourse: SeedCourse = {
  key: "system-design",
  slug: "system-design-faang",
  title: "System Design: FAANG",
  subtitle: "Learn to design systems that stay fast and correct for millions of people, and to explain your choices in an interview.",
  summary: `System design questions have no single right answer. What counts is whether you can find out what is needed, do the arithmetic, choose between options and say what each choice costs.

You start with the building blocks: load balancing, caching, databases, queues and protection against failure. Every module opens with a narrated cartoon that explains one of them with a story from everyday life: a supermarket, a kitchen, a library. Then it goes into detail, checks you with a quiz and lets you build a small working version of it in the code editor. Then you put the blocks together in eight case studies: short links, feeds, chat, ride matching, booking and payments, video, search and monitoring. In the design drills you write a full design, and your instructor grades it with a published rubric.

This is an independent course. It is not connected to or endorsed by any company, and all examples use invented products.`,
  outcomes: [
    "Lead a 45-minute design interview from an open question to a clear design",
    "Estimate traffic, storage and bandwidth without a calculator",
    "Choose where to cache, how to split a database and when to use a queue",
    "Design for failure with timeouts, retries, idempotency and rate limits",
    "Explain what every decision costs, and when you would decide differently",
  ],
  level: "intermediate",
  category: "computer-science",
  instructor: "elena",
  status: "published",
  modules: [...foundations, ...caseStudies],
};
