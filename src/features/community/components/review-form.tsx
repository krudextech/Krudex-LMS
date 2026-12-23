"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Star, Trash2 } from "lucide-react";
import { Button, Field, IconButton, Textarea, useToast } from "@/components/ui";
import { ConfirmDialog } from "@/features/studio/components/confirm-dialog";
import { cn } from "@/lib/cn";
import { deleteReview, saveReview } from "../actions";

const WORDS = ["Poor", "Fair", "Good", "Very good", "Excellent"];

export function ReviewForm({ courseId, review }: { courseId: string; review: { rating: number; body: string } | null }) {
  const router = useRouter();
  const { toast } = useToast();
  const [rating, setRating] = useState(review?.rating ?? 0);
  const [body, setBody] = useState(review?.body ?? "");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!rating) return setError("Pick a rating from 1 to 5 stars.");
    setPending(true);
    const res = await saveReview({ courseId, rating, body });
    setPending(false);
    setError(res.ok ? null : res.error.message);
    if (!res.ok) return;
    toast({ title: review ? "Review updated" : "Thanks for your review", variant: "success" });
    router.refresh();
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4 rounded-card border border-border bg-surface p-4">
      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-medium text-text">{review ? "Your rating" : "Rate this course"}</legend>
        <div className="flex items-center gap-1">
          {WORDS.map((word, i) => (
            <label key={word} className="cursor-pointer rounded-control p-1 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-(--focus)">
              <input type="radio" name="rating" value={i + 1} checked={rating === i + 1} onChange={() => setRating(i + 1)} className="sr-only" />
              <Star strokeWidth={1.5} aria-hidden="true" className={cn("size-6", i < rating ? "fill-warning text-warning" : "text-border-strong")} />
              <span className="sr-only">
                {i + 1} {i === 0 ? "star" : "stars"}, {word}
              </span>
            </label>
          ))}
          <span aria-hidden="true" className="pl-2 text-sm text-muted">
            {rating ? WORDS[rating - 1] : ""}
          </span>
        </div>
      </fieldset>
      <Field label="Your review" hint="Optional. What helped, and who is this course for? Your name is shown with it.">
        <Textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={2000} className="min-h-24" />
      </Field>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <Button type="submit" size="sm" className="self-start" loading={pending}>
        {review ? "Update review" : "Post review"}
      </Button>
    </form>
  );
}

export function DeleteReviewButton({ courseId, userId, authorName }: { courseId: string; userId: string; authorName: string }) {
  const router = useRouter();
  const { toast } = useToast();
  return (
    <ConfirmDialog
      danger
      title="Delete this review?"
      description="It no longer counts towards the course rating. This can't be undone."
      confirmLabel="Delete review"
      onConfirm={async () => {
        const res = await deleteReview(courseId, userId);
        if (res.ok) router.refresh();
        else toast({ title: "Couldn't delete the review", description: res.error.message, variant: "danger" });
      }}
      trigger={
        <IconButton label={`Delete review by ${authorName}`} size="sm">
          <Trash2 strokeWidth={1.5} aria-hidden="true" className="size-4" />
        </IconButton>
      }
    />
  );
}
