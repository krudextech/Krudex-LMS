import { CourseCover } from "@/components/art";
import { cn } from "@/lib/cn";
import { publicUrl } from "@/lib/storage";

type CourseThumbProps = {
  title: string;
  coverPath: string | null;
  coverSeed: number;
  categoryName?: string | null;
  className?: string;
  /** Use "share" only for Open Graph images. */
  variant?: "card" | "share";
};

/** The instructor's uploaded cover if there is one, otherwise the generated cover. Always 16:9, decorative. */
export function CourseThumb({ title, coverPath, coverSeed, categoryName, className, variant = "card" }: CourseThumbProps) {
  if (coverPath) {
    return (
      // Covers are user uploads of unknown size; a plain img with fixed aspect keeps layout stable.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={publicUrl("covers", coverPath)}
        alt=""
        loading="lazy"
        className={cn("aspect-video w-full rounded-card object-cover", className)}
      />
    );
  }
  return (
    <CourseCover
      seed={coverSeed}
      title={title}
      categoryName={categoryName ?? undefined}
      variant={variant}
      className={cn("aspect-video h-auto w-full overflow-hidden rounded-card", className)}
    />
  );
}
