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
  /** Print the title on the cover. Off by default: almost everywhere the title already sits beside it. */
  lettered?: boolean;
  /** Fill the parent's box instead of keeping 16:9; the edges of the art are cropped. */
  fill?: boolean;
};

/** The instructor's uploaded cover if there is one, otherwise the generated cover. Always 16:9, decorative. */
export function CourseThumb({ title, coverPath, coverSeed, categoryName, className, variant = "card", lettered = false, fill = false }: CourseThumbProps) {
  if (coverPath) {
    return (
      // Covers are user uploads of unknown size; a plain img with fixed aspect keeps layout stable.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={publicUrl("covers", coverPath)}
        alt=""
        loading="lazy"
        className={cn(fill ? "size-full rounded-none object-cover" : "aspect-video w-full rounded-card object-cover", className)}
      />
    );
  }
  return (
    <CourseCover
      seed={coverSeed}
      title={title}
      categoryName={categoryName ?? undefined}
      variant={variant}
      artOnly={!lettered}
      preserveAspectRatio={fill ? (lettered ? "xMinYMid slice" : "xMidYMid slice") : undefined}
      className={cn(fill ? "size-full overflow-hidden rounded-none" : "aspect-video h-auto w-full overflow-hidden rounded-card", className)}
    />
  );
}
