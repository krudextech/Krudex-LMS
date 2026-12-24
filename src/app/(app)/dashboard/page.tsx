import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { EmptyEnrollments } from "@/components/art";
import { Button, Card, EmptyState } from "@/components/ui";
import { Badges, RecentCertificates } from "@/features/dashboard/components/achievements";
import { AllDoneCard, ContinueCard, WeeklyGoal } from "@/features/dashboard/components/continue-and-goal";
import { RingsSeen } from "@/features/dashboard/components/first-view";
import { MyCourses, Recommended } from "@/features/dashboard/components/courses-sections";
import { PlanList } from "@/features/planner/components/plan-list";
import { getPlan } from "@/features/planner/queries";
import { getDashboardData } from "@/features/dashboard/queries";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Dashboard" };

const UPCOMING_SHOWN = 3;

// Reads the session, so it renders under this route's loading.tsx (an implicit Suspense boundary).
export default async function DashboardPage() {
  const user = await requireUser("/dashboard");
  if (!user.onboarded) redirect("/onboarding");
  const [data, plan] = await Promise.all([getDashboardData(user), getPlan(user)]);
  // Overdue work first, then what comes next.
  const upcoming = plan.items.filter((i) => !i.done).slice(0, UPCOMING_SHOWN);
  const firstName = user.fullName.split(/\s+/)[0];

  return (
    <div className="flex min-w-0 flex-col gap-8">
      {data.continueCourse && <RingsSeen />}
      <h1 className="break-words text-3xl">Welcome back, {firstName}</h1>

      {data.courses.length === 0 ? (
        <EmptyState
          illustration={<EmptyEnrollments />}
          title="You haven't started a course yet"
          description="Every course on Krudex is free. Enroll in one, finish its lessons, and earn a certificate you can share."
          action={
            <Button asChild>
              <Link href="/courses">Browse courses</Link>
            </Button>
          }
          titleAs="h2"
        />
      ) : (
          <div className="grid items-start gap-x-6 gap-y-8 lg:grid-cols-3 lg:grid-rows-[auto_1fr]">
            <div className="flex min-w-0 flex-col gap-8 lg:col-span-2">
              {data.continueCourse ? <ContinueCard course={data.continueCourse} /> : <AllDoneCard />}
              <MyCourses courses={data.courses} continuing={data.continueCourse} />
            </div>
            <div className="flex min-w-0 flex-col gap-6 lg:col-start-3 lg:row-span-2 lg:row-start-1">
              <WeeklyGoal weekly={data.weekly} />
              <Card as="section" aria-labelledby="upcoming-heading" className="flex min-w-0 flex-col gap-4">
                <div className="flex items-baseline justify-between gap-4">
                  <h2 id="upcoming-heading" className="text-xl">
                    Upcoming
                  </h2>
                  <Link href="/calendar" className="text-sm font-medium text-accent underline-offset-4 hover:underline">
                    Calendar
                  </Link>
                </div>
                {upcoming.length ? (
                  <PlanList items={upcoming} today={plan.today} />
                ) : (
                  <p className="text-sm text-muted">Nothing is due. Open a course from My learning to set a finish date.</p>
                )}
              </Card>
              <RecentCertificates certificates={data.certificates} />
              <Badges badges={data.badges} />
            </div>
            {/* After the side column on phones: the learner's own goal and dates come before suggestions. */}
            <div className="min-w-0 lg:col-span-2">
              <Recommended recommended={data.recommended} />
            </div>
          </div>
      )}
      {data.courses.length === 0 && <Recommended recommended={data.recommended} />}
    </div>
  );
}
