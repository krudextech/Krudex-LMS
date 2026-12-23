"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { StudioQuestion } from "../queries";
import { QuestionThread } from "./questions";

export function StudioQuestions({ questions, canPost }: { questions: StudioQuestion[]; canPost: boolean }) {
  const router = useRouter();
  return (
    <ul className="flex flex-col gap-3">
      {questions.map((q) => (
        <li key={q.id}>
          <QuestionThread
            question={q}
            canPost={canPost}
            onChange={() => router.refresh()}
            context={
              <p className="text-sm text-muted">
                {q.courseTitle}:{" "}
                <Link href={q.lessonHref} className="font-medium text-accent underline-offset-4 hover:underline">
                  {q.lessonTitle}
                </Link>
              </p>
            }
          />
        </li>
      ))}
    </ul>
  );
}
