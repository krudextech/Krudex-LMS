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
  /** Fill the parent's box instead of keeping 16:9; only the right side of the art is cropped. */
  fill?: boolean;
};

/** The instructor's uploaded cover if there is one, otherwise the generated cover. Always 16:9, decorative. */
export function CourseThumb({ title, coverPath, coverSeed, categoryName, className, variant = "card", fill = false }: CourseThumbProps) {
  if (coverPath) {
    return (
      // Covers are user uploads of unknown size; a plain img with fixed aspect keeps layout stable.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={publicUrl("covers", coverPath)}
        alt=""
        loading="lazy"
        className={cn(fill ? "size-full rounded-none object-cover object-left" : "aspect-video w-full rounded-card object-cover", className)}
      />
    );
  }
  return (
    <CourseCover
      seed={coverSeed}
      title={title}
      categoryName={categoryName ?? undefined}
      variant={variant}
      preserveAspectRatio={fill ? "xMinYMid slice" : undefined}
      className={cn(fill ? "size-full overflow-hidden rounded-none" : "aspect-video h-auto w-full overflow-hidden rounded-card", className)}
    />
  );
}
