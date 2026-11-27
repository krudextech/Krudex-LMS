import { Avatar as AvatarPrimitive } from "radix-ui";
import { cn } from "@/lib/cn";

type AvatarSize = "sm" | "md" | "lg";

const sizes: Record<AvatarSize, string> = {
  sm: "size-8 text-xs",
  md: "size-10 text-sm",
  lg: "size-16 text-xl",
};

/** First letter of the first and last word, so "Priya Raman" becomes "PR". */
function initialsOf(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const picked = words.length > 1 ? [words[0], words[words.length - 1]] : words.slice(0, 1);
  return picked.map((word) => word[0]?.toUpperCase()).join("");
}

type AvatarProps = {
  name: string;
  src?: string | null;
  /** Defaults to the name. Pass an empty string when the name is already shown next to the avatar. */
  alt?: string;
  size?: AvatarSize;
  className?: string;
};

export function Avatar({ name, src, alt = name, size = "md", className }: AvatarProps) {
  return (
    <AvatarPrimitive.Root
      className={cn(
        "inline-flex shrink-0 select-none items-center justify-center overflow-hidden rounded-full border border-border",
        "bg-accent-soft font-medium text-accent",
        sizes[size],
        className,
      )}
    >
      {src && <AvatarPrimitive.Image src={src} alt={alt} className="size-full object-cover" />}
      <AvatarPrimitive.Fallback {...(alt ? { role: "img", "aria-label": alt } : { "aria-hidden": true })}>
        {initialsOf(name)}
      </AvatarPrimitive.Fallback>
    </AvatarPrimitive.Root>
  );
}
