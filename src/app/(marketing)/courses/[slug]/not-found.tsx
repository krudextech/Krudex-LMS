import Link from "next/link";
import { NotFoundArt } from "@/components/art";
import { Button, EmptyState } from "@/components/ui";

export default function CourseNotFound() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="sr-only">Course not found</h1>
      <EmptyState
        titleAs="h2"
        illustration={<NotFoundArt />}
        title="We couldn't find that course"
        description="It may have been renamed, unpublished, or the link may have a typo. Browse the catalog to find what you were after."
        action={
          <Button asChild>
            <Link href="/courses">Browse courses</Link>
          </Button>
        }
      />
    </div>
  );
}
