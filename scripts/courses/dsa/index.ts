import type { SeedCourse } from "../../seed-data";
import { part1 } from "./part1";
import { part2 } from "./part2";

export const dsaCourse: SeedCourse = {
  key: "dsa",
  slug: "dsa-from-scratch-to-advanced",
  title: "DSA from Scratch to Advanced",
  subtitle: "Watch each algorithm move, then write it yourself. The patterns behind coding interviews, in JavaScript or Python, right in your browser.",
  summary: `Learn data structures and algorithms by doing them. Every module starts with a narrated animation that explains the idea step by step, describes the pattern in plain words, and then puts you in a code editor with real tests. Nothing to install: JavaScript and Python both run in your browser.

The 47 exercises cover the patterns that coding interviews and contests are built from, each marked easy, medium or hard. You start with how to judge the speed of a loop and finish with Fenwick trees, dynamic programming and hard contest problems.

The last module is about contests: how they work, a weekly training plan, and how to learn from the problems you miss.`,
  outcomes: [
    "Read a problem's limits and choose an algorithm that is fast enough",
    "Recognise the pattern behind a problem: hashing, two pointers, sliding window, stack or binary search",
    "Write linked list, tree, heap and graph code without looking it up",
    "Turn a slow recursive solution into dynamic programming",
    "Use union-find, tries and Fenwick trees when simpler tools are too slow",
    "Prepare for coding contests with a weekly plan and a mistake log",
  ],
  level: "beginner",
  category: "computer-science",
  instructor: "elena",
  status: "published",
  modules: [...part1, ...part2],
};
