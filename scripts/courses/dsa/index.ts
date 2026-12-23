import type { SeedCourse } from "../../seed-data";
import { part1 } from "./part1";
import { part2 } from "./part2";

export const dsaCourse: SeedCourse = {
  key: "dsa",
  slug: "dsa-from-scratch-to-guardian",
  title: "DSA from Scratch to Guardian",
  subtitle: "Watch each algorithm move, then write it yourself. LeetCode patterns in JavaScript or Python, right in your browser.",
  summary: `Learn data structures and algorithms by doing them. Every module starts with a short animation of the idea, explains the pattern in plain words, and then puts you in a code editor with real tests. Nothing to install: JavaScript and Python both run in your browser.

The 47 exercises follow the patterns that LeetCode problems are built from, and each one links to the matching LeetCode problem so you can submit it there as well. You start with how to judge the speed of a loop and finish with Fenwick trees, dynamic programming and hard contest problems.

The last module is about contests: how the Knight and Guardian badges work, a weekly training plan, and how to learn from the problems you miss. The badge itself is earned in LeetCode contests. This course gives you the tools and the plan.`,
  outcomes: [
    "Read a problem's limits and choose an algorithm that is fast enough",
    "Recognise the pattern behind a problem: hashing, two pointers, sliding window, stack or binary search",
    "Write linked list, tree, heap and graph code without looking it up",
    "Turn a slow recursive solution into dynamic programming",
    "Use union-find, tries and Fenwick trees when simpler tools are too slow",
    "Prepare for LeetCode contests with a weekly plan and a mistake log",
  ],
  level: "beginner",
  category: "computer-science",
  instructor: "elena",
  status: "published",
  modules: [...part1, ...part2],
};
