"use client";

import { Suspense, type ComponentProps } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

const variants = {
  // Fills the header's height, so the current page's bar sits on the header's bottom edge.
  top:
    "relative inline-flex h-16 items-center px-3 text-sm font-medium text-muted hover:text-text aria-[current=page]:text-text " +
    "after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:bg-transparent aria-[current=page]:after:bg-accent",
  side:
    "flex items-center gap-3 rounded-control px-3 py-2 text-sm font-medium text-muted hover:bg-surface-2 hover:text-text " +
    "aria-[current=page]:bg-accent-soft aria-[current=page]:text-accent",
  tab: "flex h-16 flex-col items-center justify-center gap-1 text-xs font-medium text-muted aria-[current=page]:text-accent",
} as const;

type NavLinkProps = Omit<ComponentProps<typeof Link>, "href"> & {
  href: string;
  variant: keyof typeof variants;
  /** Match the exact path only, for links such as `/studio` whose children have their own entries. */
  end?: boolean;
  /** Other route prefixes that belong to this entry. */
  also?: string[];
};

/**
 * A link that marks itself with aria-current="page" and stands out when its route is active.
 * The pathname is request data under cacheComponents, so the active state streams in behind Suspense;
 * the plain link is the static fallback and keeps the shell prerenderable on dynamic routes.
 */
export function NavLink(props: NavLinkProps) {
  return (
    <Suspense fallback={<StyledLink {...props} end={undefined} also={undefined} active={false} />}>
      <ActiveNavLink {...props} />
    </Suspense>
  );
}

function ActiveNavLink({ href, end = false, also = [], ...props }: NavLinkProps) {
  const pathname = usePathname();
  const active = pathname === href || (!end && [href, ...also].some((p) => pathname === p || pathname.startsWith(`${p}/`)));
  return <StyledLink href={href} {...props} active={active} />;
}

function StyledLink({ href, variant, active, className, ...props }: Omit<NavLinkProps, "end" | "also"> & { active: boolean; end?: undefined; also?: undefined }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(variants[variant], className)}
      {...props}
    />
  );
}
