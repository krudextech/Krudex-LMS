/** Routes that need a signed-in user. src/proxy.ts redirects visitors to /login?next=… for these. */
export const PROTECTED_PREFIXES = [
  "/onboarding",
  "/dashboard",
  "/my-learning",
  "/grades",
  "/notes",
  "/saved",
  "/calendar",
  "/learn",
  "/certificates",
  "/notifications",
  "/settings",
  "/teach/apply",
  "/studio",
  "/admin",
] as const;

export function isProtected(pathname: string): boolean {
  return PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/** Only same-site relative paths are allowed as post-login destinations (prevents open redirects). */
export function safeNext(next: unknown, fallback = "/dashboard"): string {
  if (typeof next !== "string" || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}
