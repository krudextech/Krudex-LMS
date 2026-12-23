import type { Metadata } from "next";
import Link from "next/link";
import { EmptySearch } from "@/components/art";
import { Button, EmptyState } from "@/components/ui";
import { StudioQuestions } from "@/features/community/components/studio-questions";
import { getStudioQuestions } from "@/features/community/queries";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Questions" };

export default async function StudioQuestionsPage({ searchParams }: PageProps<"/studio/questions">) {
  const all = (await searchParams).show === "all";
  const user = await requireUser("/studio/questions");
  const questions = await getStudioQuestions(user, !all);
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl">Questions</h1>
          <p className="text-muted">{all ? "Every question on your courses." : "Questions on your courses that aren't resolved."}</p>
        </div>
        <Button asChild variant="secondary" size="sm">
          <Link href={all ? "/studio/questions" : "/studio/questions?show=all"}>{all ? "Show open only" : "Show resolved too"}</Link>
        </Button>
      </div>
      {questions.length === 0 ? (
        <EmptyState
          titleAs="h2"
          illustration={<EmptySearch />}
          title={all ? "No questions yet" : "No open questions"}
          description="When a learner asks something in a lesson, it shows up here and you get a notification."
        />
      ) : (
        <StudioQuestions questions={questions} canPost={!user.suspended} />
      )}
    </div>
  );
}
