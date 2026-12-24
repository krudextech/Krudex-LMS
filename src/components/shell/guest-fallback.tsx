"use client";

import { useSyncExternalStore, type ReactNode } from "react";

const noSubscription = () => () => {};
const hasSessionCookie = () => /(^|; )sb-[^=]+-auth-token(\.\d+)?=/.test(document.cookie);

/**
 * The visitor's version of a header part, shown while the session is read. Someone with a session cookie gets a blank
 * space instead, so "Log in" does not flash each time a learner opens the catalog. Only a visual hint: the server decides.
 */
export function GuestFallback({ children }: { children: ReactNode }) {
  const signedIn = useSyncExternalStore(noSubscription, hasSessionCookie, () => false);
  return <div className={signedIn ? "invisible contents" : "contents"}>{children}</div>;
}
