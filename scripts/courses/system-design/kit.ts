import type { SeedLesson } from "../../seed-data";
import { moduleKit } from "../dsa/kit";

export const kit = (prefix: string) => moduleKit(prefix, "sd");

/** A written design, graded by the instructor. Every drill uses the same rubric, so learners can compare their scores. */
export const drill = (key: string, title: string, brief: string): SeedLesson => ({
  key: `sd-${key}`,
  title,
  kind: "assignment",
  durationSec: 2700,
  dueAfterDays: 21,
  bodyMd: `${brief.trim()}

## What to submit

One or two pages, or a PDF with a diagram:

1. **Requirements.** What the system must do, what it won't do, and the numbers you assumed.
2. **Estimate.** Requests per second at the peak, and storage for one year. Show the arithmetic.
3. **Design.** The main parts, and the path of one read and one write through them.
4. **One hard part.** Pick the most difficult decision. Compare two options and choose one.
5. **Failure.** What breaks first, and what the user sees when it does.

Set a timer for 45 minutes. An unfinished design with clear reasoning is worth more than a copied one.

## How it is graded

| Part | Points |
|---|---|
| Requirements are specific and leave things out on purpose | 20 |
| Arithmetic is shown and within a factor of ten | 20 |
| Read and write paths are complete and consistent | 25 |
| The hard part compares two real options and their costs | 25 |
| Failure is described from the user's side | 10 |`,
});
