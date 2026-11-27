"use client";

import { Suspense, type ComponentProps } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

const variants = {
  top: "inline-flex items-center rounded-control px-3 py-2 text-sm font-medium text-muted hover:text-text",
  side: "flex items-center gap-3 rounded-control px-3 py-2 text-sm font-medium text-muted hover:bg-surface-2 hover:text-text",
} as const;

type NavLinkProps = Omit<ComponentProps<typeof Link>, "href"> & {
  href: string;
  variant: keyof typeof variants;
  /** Match the exact path only, for links such as `/studio` whose children have their own entries. */
  end?: boolean;
};

/**
 * A link that marks itself with aria-current="page" and an accent fill when its route is active.
 * The pathname is request data under cacheComponents, so the active state streams in behind Suspense;
 * the plain link is the static fallback and keeps the shell prerenderable on dynamic routes.
 */
export function NavLink(props: NavLinkProps) {
  return (
    <Suspense fallback={<StyledLink {...props} active={false} />}>
      <ActiveNavLink {...props} />
    </Suspense>
  );
}

function ActiveNavLink({ href, end = false, ...props }: NavLinkProps) {
  const pathname = usePathname();
  const active = pathname === href || (!end && pathname.startsWith(`${href}/`));
  return <StyledLink href={href} {...props} active={active} />;
}

function StyledLink({ href, variant, active, className, ...props }: Omit<NavLinkProps, "end"> & { active: boolean }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(variants[variant], "aria-[current=page]:bg-accent-soft aria-[current=page]:text-accent", className)}
      {...props}
    />
  );
}
