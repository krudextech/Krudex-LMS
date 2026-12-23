import { Skeleton } from "@/components/ui";
import { getEnrollmentProgress } from "@/features/catalog/queries";
import { getCurrentUser, isAdmin } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { getMyReview, getReviews } from "../queries";
import { DeleteReviewButton, ReviewForm } from "./review-form";
import { Rating, Stars } from "./rating";

type Props = { course: { id: string; instructor_id: string; rating_avg: number | null; rating_count: number } };

/** Reads the session, so render inside <Suspense fallback={<ReviewsSkeleton />}>. */
export async function ReviewsSection({ course }: Props) {
  const [user, reviews] = await Promise.all([getCurrentUser(), getReviews(course.id)]);
  const enrolled = user && !user.suspended && user.id !== course.instructor_id ? (await getEnrollmentProgress(course.id, user.id)).enrolled : false;
  const mine = enrolled && user ? await getMyReview(course.id, user.id) : null;
  return (
    <div className="flex flex-col gap-4">
      <Rating average={course.rating_avg} count={course.rating_count} className="text-lg" />
      {enrolled && <ReviewForm key={mine ? "edit" : "new"} courseId={course.id} review={mine} />}
      {reviews.length === 0 ? (
        <p className="text-muted">No reviews yet. {!enrolled && "Learners who enroll can leave one."}</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {reviews.map((r) => (
            <li key={r.user_id} className="flex min-w-0 flex-col gap-2 rounded-card border border-border bg-surface p-4">
              <div className="flex items-center justify-between gap-2">
                <Stars rating={r.rating} />
                {user && (user.id === r.user_id || isAdmin(user)) && <DeleteReviewButton courseId={course.id} userId={r.user_id} authorName={r.author_name} />}
              </div>
              {r.body && <p className="whitespace-pre-wrap break-words text-sm text-text">{r.body}</p>}
              <p className="mt-auto text-xs text-muted">
                {r.author_name}, {formatDate(r.updated_at)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export const ReviewsSkeleton = () => (
  <div aria-busy="true" className="grid gap-4 sm:grid-cols-2">
    <Skeleton className="h-28 w-full" />
    <Skeleton className="h-28 w-full" />
  </div>
);
