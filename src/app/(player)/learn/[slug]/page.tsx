import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { EmptyState } from "@/components/ui";
import { PlayerSkeleton } from "@/features/learning/components/player-skeleton";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export default function ResumePage(props: PageProps<"/learn/[slug]">) {
  return (
    <Suspense fallback={<PlayerSkeleton />}>
      <Resume params={props.params} />
    </Suspense>
  );
}

/** Sends the learner to the lesson they last visited, or the first lesson. */
async function Resume({ params }: { params: PageProps<"/learn/[slug]">["params"] }) {
  const { slug } = await params;
  const user = await requireUser(`/learn/${slug}`);
  const supabase = await createClient();

  const { data: course } = await supabase
    .from("courses")
    .select("id, modules(position, lessons(id, position))")
    .eq("slug", slug)
    .maybeSingle();
  if (!course) notFound();

  const lessons = [...course.modules]
    .sort((a, b) => a.position - b.position)
    .flatMap((m) => [...m.lessons].sort((a, b) => a.position - b.position));
  const { data: enrollment } = await supabase
    .from("enrollments")
    .select("last_lesson_id")
    .eq("user_id", user.id)
    .eq("course_id", course.id)
    .maybeSingle();

  const target = lessons.find((l) => l.id === enrollment?.last_lesson_id) ?? lessons[0];
  if (target) redirect(`/learn/${slug}/${target.id}`);

  return (
    <main id="main" className="mx-auto w-full max-w-3xl p-6">
      <h1 className="sr-only">Course player</h1>
      <EmptyState
        titleAs="h2"
        title="This course has no lessons yet"
        description="The instructor hasn't added any lessons. Check back soon."
        action={
          <Link className="font-medium text-accent underline-offset-4 hover:underline" href={`/courses/${slug}`}>
            Back to the course page
          </Link>
        }
      />
    </main>
  );
}
