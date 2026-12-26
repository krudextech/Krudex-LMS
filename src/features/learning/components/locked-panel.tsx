import Link from "next/link";
import { Button, EmptyState } from "@/components/ui";
import { NoAccessArt } from "@/components/art";
import { EnrollButton } from "./enroll-button";

type LockedPanelProps = {
  courseId: string;
  courseTitle: string;
  enrolled: boolean;
  suspended: boolean;
};

/** Shown instead of lesson content when the database returned none. */
export function LockedPanel({ courseId, courseTitle, enrolled, suspended }: LockedPanelProps) {
  if (enrolled) {
    return (
      <EmptyState
        titleAs="h2"
        illustration={<NoAccessArt />}
        title="This lesson isn't ready yet"
        description="The instructor hasn't added content here. Use Next lesson to carry on, or check back later."
      />
    );
  }
  return (
    <EmptyState
      titleAs="h2"
      illustration={<NoAccessArt />}
      title="Enroll to continue"
      description={
        suspended
          ? "Your account is suspended, so you can't enroll in courses right now. If you think this is a mistake, contact us and an admin will take a look."
          : `This lesson is part of ${courseTitle}. Enrolling is free and keeps your progress, notes and certificate together.`
      }
      action={
        suspended ? (
          <Button asChild variant="secondary">
            <Link href="/contact">Contact us</Link>
          </Button>
        ) : (
          <EnrollButton courseId={courseId} />
        )
      }
    />
  );
}
