# System Design: FAANG – guide for lecturers

For instructors only: it contains example answers. The course has 14 modules. Each has a cartoon, an article, at least one coding exercise and a quiz. Six modules end with a design drill that you grade.

## Teaching one module (90 minutes)

| Minutes | What to do |
|---|---|
| 0–10 | Watch the cartoon together. Ask: "What is the queue, the shelf or the ticket in our own app?" |
| 10–30 | Go through the article. Draw the read path and the write path on the board. |
| 30–35 | Quiz, everyone alone. Discuss the question with the most wrong answers. |
| 35–65 | Coding exercise in pairs. The hints are there, so let them get stuck for a while first. |
| 65–85 | One "what if": remove a box from the drawing, or multiply the traffic by 100. |
| 85–90 | Everyone writes one sentence: "I choose A because of X. It costs us Y." |

Over a term, plan one module a week. The modules 1–6 come first and in order. The case studies can be taken in any order, except that 14 contains the final project.

## Grading the drills

Open **Studio → Grading**. Every drill uses the same table of 100 points, which learners can see. Three rules keep grades fair:

- **Reward reasoning, not the "right" product.** Two opposite designs can both get full marks.
- **An estimate is correct within a factor of ten.** Take points off for missing arithmetic, not for other assumptions.
- **Always comment on the hard part.** One question ("What happens if this server stops here?") helps more than a list of mistakes.

| Points | What it looks like |
|---|---|
| 90–100 | Names the costs of its own choices without being asked |
| 70–89 | Complete paths; compares options, but one cost is missing |
| 50–69 | Correct parts, but it isn't clear why they were chosen |
| Below 50 | A list of technologies without requirements or numbers |

## What a strong answer contains

The numbers are examples based on the stated assumptions.

**Canteen pre-orders.** 40,000 orders in 30 minutes is about 22 a second; with a peak of 5 times, 110. One relational database is enough, and saying so is worth points. The hard part is the limited number of portions: reduce the count and create the order in one step. The menu can be cached, the number of remaining portions only for display. If the app fails at 11:20, the canteen needs a printed list.

**National library catalogue.** 80 million books at 2 KB are 160 GB. With 2 million searches a day, plan for about 200 a second at the peak. Search uses its own index, which may be a little behind. The reservation doesn't: it checks and reserves a copy in one step in the main database, and expires after three days.

**Tickets for a big match.** 2 million people in the first seconds can't all reach the database. A waiting room lets in a fixed number per second and shows each person their place. The rule "one ticket per match and seat" is in the database. A seat is held for 5 minutes. Payments carry an idempotency key. Strong answers say what happens to a payment that arrives after the hold has expired: refund it, or confirm if the seat is still free.

**Family photo album.** 300 photos of 3 MB from each of 20 million families are about 18 PB a year, so storage cost is the hard part. The phone uploads in parts straight to file storage. A queue makes small versions, and slow connections load those first. Access is checked for every album, and links to photos expire. Originals are kept in two places, and deleting is delayed by some days.

**Nearest ambulance.** 6,000 vehicles that report every 5 seconds make 1,200 small writes a second, and there is less than one call a second. So this isn't about scale but about never being down: two regions, a phone line as a fallback, and vehicles that keep their last task when they lose the network. Compare travel times, not straight lines. A person confirms, and an ambulance can be assigned only once.

**Final project: food delivery.** With 3 million orders a day and 80% of them in 4 hours, expect about 170 a second, and 500 at the peak. 200,000 riders who report every 5 seconds make 40,000 position updates a second: keep only the latest in memory. Look for at least five modules: search index, cached menus, order states and payment with idempotency, a stream of order events, matching by area, open connections for the map, and monitoring. The best answers leave something out on purpose and say why.

## Is it original?

All stories, texts, exercises, test data, drawings and narration were made for this course. The topics are standard in this field. When you add material, write your own instead of rewording a page or a book. The course isn't connected to any company, so use invented product names in new tasks.
