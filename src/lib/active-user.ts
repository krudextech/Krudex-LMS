import { fail, type ActionResult } from "@/lib/action";
import { getCurrentUser, type CurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

type Ctx = { ok: true; user: CurrentUser; supabase: Awaited<ReturnType<typeof createClient>> };

/** The signed-in, not suspended user and a client acting as them, or the failure an action should return. */
export async function activeUser(): Promise<Ctx | Extract<ActionResult<never>, { ok: false }>> {
  const user = await getCurrentUser();
  if (!user) return fail("UNAUTHENTICATED", "Your session has ended. Log in and try again.") as Extract<ActionResult<never>, { ok: false }>;
  if (user.suspended) return fail("FORBIDDEN", "Your account is suspended, so changes can't be saved.") as Extract<ActionResult<never>, { ok: false }>;
  return { ok: true, user, supabase: await createClient() };
}
