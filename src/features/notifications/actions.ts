"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fail, fromDbError, ok, parse, type ActionResult } from "@/lib/action";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

// Marking as read stays allowed for suspended accounts: it only clears the bell and changes no content.

export async function markRead(id: string): Promise<ActionResult<null>> {
  const input = parse(z.object({ id: z.uuid() }), { id });
  if (!input.ok) return input.result;
  const user = await getCurrentUser();
  if (!user) return fail("UNAUTHENTICATED", "Your session has ended. Log in again.");

  const supabase = await createClient();
  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", input.data.id)
    .eq("user_id", user.id)
    .is("read_at", null);
  if (error) return fromDbError(error);
  // The shell's bell count lives in the layout.
  revalidatePath("/", "layout");
  return ok(null);
}

export async function markAllRead(): Promise<ActionResult<null>> {
  const user = await getCurrentUser();
  if (!user) return fail("UNAUTHENTICATED", "Your session has ended. Log in again.");

  const supabase = await createClient();
  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", user.id)
    .is("read_at", null);
  if (error) return fromDbError(error);
  revalidatePath("/", "layout");
  return ok(null);
}
