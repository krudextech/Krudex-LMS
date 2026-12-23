import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Card, IconButton } from "@/components/ui";
import { PlanList } from "@/features/planner/components/plan-list";
import { StudyDaysForm } from "@/features/planner/components/planner-forms";
import { getPlan, type PlanItem } from "@/features/planner/queries";
import { WEEKDAYS, monthGrid, shiftMonth, weekday } from "@/features/planner/schedule";
import { requireUser } from "@/lib/auth";
import { cn } from "@/lib/cn";
import { dateFormatter } from "@/lib/format";

export const metadata: Metadata = { title: "Calendar" };

const monthName = dateFormatter({ month: "long", year: "numeric", timeZone: "UTC" });
const dayName = dateFormatter({ day: "numeric", month: "long", timeZone: "UTC" });

const itemTone = (i: PlanItem) => (i.done ? "bg-success-soft text-success" : i.late ? "bg-danger-soft text-danger" : "bg-accent-soft text-accent");

export default async function CalendarPage({ searchParams }: PageProps<"/calendar">) {
  const raw = (await searchParams).month;
  const user = await requireUser("/calendar");
  const plan = await getPlan(user);
  const month = typeof raw === "string" && /^20\d\d-(0[1-9]|1[0-2])$/.test(raw) ? raw : plan.today.slice(0, 7);
  const title = monthName.format(new Date(`${month}-01`));
  const inMonth = plan.items.filter((i) => i.day.startsWith(month));
  const overdue = plan.items.filter((i) => i.late && !i.done && !i.day.startsWith(month));
  const paced = plan.courses.filter((c) => c.perDay !== null);

  return (
    <div className="flex min-w-0 flex-col gap-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl">Calendar</h1>
        <p className="text-muted">Assignment due dates and the finish dates you set.</p>
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-3">
        <section aria-labelledby="month-heading" className="flex min-w-0 flex-col gap-4 lg:col-span-2">
          <div className="flex items-center justify-between gap-2">
            <h2 id="month-heading" className="text-2xl">
              {title}
            </h2>
            <div className="flex items-center gap-1">
              {month !== plan.today.slice(0, 7) && (
                <Link href="/calendar" className="px-2 text-sm font-medium text-accent underline-offset-4 hover:underline">
                  This month
                </Link>
              )}
              <IconButton asChild label="Previous month">
                <Link href={`/calendar?month=${shiftMonth(month, -1)}`} scroll={false}>
                  <ChevronLeft strokeWidth={1.5} aria-hidden="true" className="size-5" />
                </Link>
              </IconButton>
              <IconButton asChild label="Next month">
                <Link href={`/calendar?month=${shiftMonth(month, 1)}`} scroll={false}>
                  <ChevronRight strokeWidth={1.5} aria-hidden="true" className="size-5" />
                </Link>
              </IconButton>
            </div>
          </div>
          <table className="w-full table-fixed border-collapse text-sm">
            <caption className="sr-only">{title}</caption>
            <thead>
              <tr>
                {WEEKDAYS.map((d) => (
                  <th key={d} scope="col" className="pb-2 text-left text-xs font-medium text-muted">
                    <abbr title={d} className="no-underline">
                      {d.slice(0, 3)}
                    </abbr>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {monthGrid(month).map((week) => (
                <tr key={week[0]}>
                  {week.map((day) => {
                    const items = plan.items.filter((i) => i.day === day);
                    const outside = !day.startsWith(month);
                    const today = day === plan.today;
                    const study = plan.studyDays.includes(weekday(day));
                    return (
                      <td key={day} aria-current={today ? "date" : undefined} className={cn("h-14 border border-border p-1 align-top sm:h-24 sm:p-2", study && !outside ? "bg-surface" : "bg-bg")}>
                        <div className="flex items-center justify-between gap-1">
                          <span className={cn("inline-flex size-6 items-center justify-center rounded-full text-xs tabular-nums", today ? "bg-accent font-semibold text-accent-fg" : outside ? "text-muted" : "text-text")}>
                            <span aria-hidden="true">{Number(day.slice(8))}</span>
                            <span className="sr-only">{dayName.format(new Date(day))}</span>
                          </span>
                          {study && !outside && (
                            <span title="Study day" className="size-1.5 rounded-full bg-accent">
                              <span className="sr-only">Study day</span>
                            </span>
                          )}
                        </div>
                        {items.length > 0 && (
                          <ul className="mt-1 flex flex-col gap-1">
                            {items.map((i) => (
                              <li key={i.key}>
                                <Link href={i.href} title={i.title} className={cn("block truncate rounded-control px-1 text-xs leading-5 underline-offset-2 hover:underline", itemTone(i))}>
                                  <span className="max-sm:sr-only">{i.title}</span>
                                  <span aria-hidden="true" className="block text-center sm:hidden">
                                    •
                                  </span>
                                </Link>
                              </li>
                            ))}
                          </ul>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <div className="flex min-w-0 flex-col gap-6">
          {overdue.length > 0 && (
            <Card as="section" aria-labelledby="overdue-heading" className="flex flex-col gap-4">
              <h2 id="overdue-heading" className="text-xl">
                Overdue
              </h2>
              <PlanList items={overdue} today={plan.today} />
            </Card>
          )}
          <Card as="section" aria-labelledby="agenda-heading" className="flex flex-col gap-4">
            <h2 id="agenda-heading" className="text-xl">
              Due in {title}
            </h2>
            {inMonth.length ? (
              <PlanList items={inMonth} today={plan.today} />
            ) : (
              <p className="text-sm text-muted">
                Nothing is due. Open a course in{" "}
                <Link href="/my-learning" className="font-medium text-accent underline-offset-4 hover:underline">
                  My learning
                </Link>{" "}
                to set a finish date.
              </p>
            )}
          </Card>
          <Card as="section" aria-labelledby="study-heading" className="flex flex-col gap-4">
            <h2 id="study-heading" className="text-xl">
              Study days
            </h2>
            <StudyDaysForm studyDays={plan.studyDays} />
            {paced.length > 0 ? (
              <ul className="flex flex-col gap-2 text-sm">
                {paced.map((c) => (
                  <li key={c.courseId}>
                    <Link href={`/my-learning/${c.slug}`} className="font-medium text-text underline-offset-4 hover:underline">
                      {c.title}
                    </Link>
                    <span className="text-muted">
                      : {c.perDay} {c.perDay === 1 ? "lesson" : "lessons"} per study day
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">Pick the days you usually learn. With a finish date set, you&apos;ll see how many lessons each day takes.</p>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
