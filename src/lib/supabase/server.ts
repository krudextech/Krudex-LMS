import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";
import type { Database } from "@/lib/database.types";
import { env } from "@/lib/env";

/**
 * Supabase client acting as the signed-in user (RLS applies). Create one per request; never share across requests.
 * Reads cookies, so callers must render inside a <Suspense> boundary (Next cacheComponents rule).
 */
export async function createClient() {
  // Marks the caller as request-time: supabase-js reads Date.now() while starting a session, which Next
  // otherwise reports as an unstable value during prerendering.
  await connection();
  const cookieStore = await cookies();
  return createServerClient<Database>(env.supabaseUrl, env.supabaseAnonKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) cookieStore.set(name, value, options);
        } catch {
          // Server Components cannot set cookies; src/proxy.ts refreshes the session on every request instead.
        }
      },
    },
  });
}
