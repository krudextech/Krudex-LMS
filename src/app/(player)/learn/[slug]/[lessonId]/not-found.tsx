import Link from "next/link";
import { NotFoundArt } from "@/components/art";
import { EmptyState } from "@/components/ui";

export default function LessonNotFound() {
  return (
    <main id="main" className="mx-auto w-full max-w-3xl p-6">
      <h1 className="sr-only">Course player</h1>
      <EmptyState
        titleAs="h2"
        illustration={<NotFoundArt />}
        title="We couldn't find that lesson"
        description="The course or lesson may have moved or been removed. Your enrolled courses are on your dashboard."
        action={
          <Link className="font-medium text-accent underline-offset-4 hover:underline" href="/dashboard">
            Go to dashboard
          </Link>
        }
      />
    </main>
  );
}
