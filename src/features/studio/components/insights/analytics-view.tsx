import { Skeleton } from "@/components/ui";
import { getAnalytics } from "../../insights-queries";
import { ChartCard } from "./chart-card";
import { CountBars, LessonFunnel } from "./charts";
import { StatCard } from "./stat-card";

const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en")} ${n === 1 ? one : many}`;

/** Stat cards and three charts for one course. Reads the session, so render behind loading.tsx or <Suspense>. */
export async function AnalyticsView({ courseId }: { courseId: string }) {
  const a = await getAnalytics(courseId);
  const enrolledInWindow = a.weeks.reduce((sum, w) => sum + w.count, 0);
  const quizTotal = a.quizBuckets.reduce((sum, b) => sum + b.count, 0);

  return (
    <div className="flex flex-col gap-6">
      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Learners enrolled" value={a.enrolled.toLocaleString("en")} />
        <StatCard
          label="Completion rate"
          value={a.completionRate === null ? "–" : `${a.completionRate}%`}
          caption={a.enrolled ? `${a.completed} of ${a.enrolled} finished` : "No learners yet"}
        />
        <StatCard
          label="Average quiz score"
          value={a.averageQuizScore === null ? "–" : `${a.averageQuizScore}%`}
          caption={a.quizAttempts ? `Across ${plural(a.quizAttempts, "attempt")}` : "No quiz attempts yet"}
        />
        <StatCard
          label="Active in last 7 days"
          value={a.activeLearners.toLocaleString("en")}
          caption={a.enrolled ? `of ${a.enrolled} enrolled` : "No learners yet"}
        />
      </dl>

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard
          id="chart-enrollments"
          title="Enrollments per week"
          description="New learners in each of the last 12 weeks. Weeks start on Monday."
          hasData={enrolledInWindow > 0}
          emptyMessage="No one has enrolled in the last 12 weeks. Share the course page to bring learners in."
          summary={`Bar chart: ${plural(enrolledInWindow, "enrollment")} over the last 12 weeks. The data table below lists each week.`}
          chart={<CountBars data={a.weeks} seriesName="Enrollments" />}
          table={{ headers: ["Week starting", "Enrollments"], rows: a.weeks.map((w) => [w.label, w.count]) }}
        />
        <ChartCard
          id="chart-quiz"
          title="Quiz score distribution"
          description="Every quiz attempt in this course, grouped by score."
          hasData={quizTotal > 0}
          emptyMessage="No quiz attempts yet. Scores appear here as learners take your quizzes."
          summary={`Bar chart of ${plural(quizTotal, "quiz attempt")} grouped by score range, from 0–9 to 90–100. The data table below lists each range.`}
          chart={<CountBars data={a.quizBuckets} seriesName="Attempts" xLabel="Score" />}
          table={{ headers: ["Score", "Attempts"], rows: a.quizBuckets.map((b) => [b.label, b.count]) }}
        />
      </div>

      <ChartCard
        id="chart-funnel"
        title="Lesson drop-off"
        description="The share of enrolled learners who completed each lesson, in curriculum order. A steep fall marks where learners leave."
        hasData={a.enrolled > 0 && a.lessons.length > 0}
        emptyMessage={a.lessons.length ? "No learners are enrolled yet, so there is nothing to compare." : "This course has no lessons yet."}
        summary={`Horizontal bar chart of completion for ${plural(a.lessons.length, "lesson")}. The data table below lists each lesson.`}
        chart={<LessonFunnel data={a.lessons.map((l) => ({ title: l.title, percent: l.percent }))} />}
        table={{ headers: ["Lesson", "Completed", "Of enrolled"], rows: a.lessons.map((l) => [l.title, l.completed, `${l.percent}%`]) }}
      />
    </div>
  );
}

export function AnalyticsSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading analytics" className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-28 w-full" />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Skeleton className="h-96 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
      <Skeleton className="h-96 w-full" />
    </div>
  );
}
