"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fail, fromDbError, ok, parse, type ActionResult } from "@/lib/action";
import { getCurrentUser, isAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { contactSchema, type ContactInput } from "./schemas";

/** Works for visitors and suspended users: it is how someone locked out reaches a person. The database limits floods. */
export async function sendMessage(input: ContactInput): Promise<ActionResult<null>> {
  const parsed = parse(contactSchema, input);
  if (!parsed.ok) return parsed.result;
  const { name, email, topic, message, website } = parsed.data;
  // Looks like success to a bot, so it has nothing to adapt to.
  if (website) return ok(null);

  const supabase = await createClient();
  const { error } = await supabase.rpc("send_support_message", { p_name: name, p_email: email, p_topic: topic, p_body: message });
  return error ? fromDbError(error) : ok(null);
}

const closeInput = z.object({ id: z.uuid(), closed: z.boolean() });

export async function setMessageClosed(input: z.input<typeof closeInput>): Promise<ActionResult<null>> {
  const parsed = parse(closeInput, input);
  if (!parsed.ok) return parsed.result;
  const user = await getCurrentUser();
  if (!user) return fail("UNAUTHENTICATED", "Your session has ended. Log in again.");
  if (!isAdmin(user) || user.suspended) return fail("FORBIDDEN", "Only admins can do this.");
  const supabase = await createClient();
  const { error } = await supabase.rpc("close_support_message", { p_id: parsed.data.id, p_closed: parsed.data.closed });
  if (error) return fromDbError(error);
  revalidatePath("/admin/messages");
  return ok(null);
}
