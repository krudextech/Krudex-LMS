"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { fail, fromDbError, formToObject, ok, parse, type ActionResult } from "@/lib/action";
import { getCurrentUser } from "@/lib/auth";
import { env } from "@/lib/env";
import { safeNext } from "@/lib/paths";
import { createClient } from "@/lib/supabase/server";
import { emailOnlySchema, newPasswordSchema, onboardingSchema, signInSchema, signUpSchema } from "./schemas";

const callbackUrl = (next: string) => `${env.siteUrl}/auth/callback?next=${encodeURIComponent(next)}`;

/** Creates the account and sends a confirmation email. Same response whether or not the email exists (no enumeration). */
export async function signUp(_prev: unknown, form: FormData): Promise<ActionResult<{ email: string }>> {
  const input = parse(signUpSchema, formToObject(form));
  if (!input.ok) return input.result;
  const { fullName, email, password, next } = input.data;

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName }, emailRedirectTo: callbackUrl(safeNext(next, "/onboarding")) },
  });
  if (error) {
    if (error.code === "weak_password") return fail("VALIDATION", "Choose a stronger password.", { password: [error.message] });
    if (error.status === 429) return fail("RATE_LIMITED", "Too many attempts. Wait a minute and try again.");
    return fail("INTERNAL", "We couldn't create your account. Try again in a moment.");
  }
  return ok({ email });
}

export async function signIn(_prev: unknown, form: FormData): Promise<ActionResult<never>> {
  const input = parse(signInSchema, formToObject(form));
  if (!input.ok) return input.result;
  const { email, password, next } = input.data;

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    if (error.code === "email_not_confirmed") {
      return fail("VALIDATION", "Confirm your email first. Open the link we sent you, then log in.");
    }
    if (error.status === 429) return fail("RATE_LIMITED", "Too many attempts. Wait a minute and try again.");
    return fail("VALIDATION", "That email and password don't match. Check them or reset your password.");
  }
  redirect(safeNext(next));
}

/** Emails a one-time sign-in link to an existing account. Always reports success (no enumeration). */
export async function sendMagicLink(_prev: unknown, form: FormData): Promise<ActionResult<{ email: string }>> {
  const input = parse(emailOnlySchema, formToObject(form));
  if (!input.ok) return input.result;
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: input.data.email,
    options: { shouldCreateUser: false, emailRedirectTo: callbackUrl(safeNext(input.data.next)) },
  });
  if (error?.status === 429) return fail("RATE_LIMITED", "Too many attempts. Wait a minute and try again.");
  return ok({ email: input.data.email });
}

export async function requestPasswordReset(_prev: unknown, form: FormData): Promise<ActionResult<{ email: string }>> {
  const input = parse(emailOnlySchema, formToObject(form));
  if (!input.ok) return input.result;
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(input.data.email, { redirectTo: callbackUrl("/reset/update") });
  if (error?.status === 429) return fail("RATE_LIMITED", "Too many attempts. Wait a minute and try again.");
  return ok({ email: input.data.email });
}

/** Sets a new password for the signed-in user (reached from the reset email, which signs them in). */
export async function updatePassword(_prev: unknown, form: FormData): Promise<ActionResult<never>> {
  const input = parse(newPasswordSchema, formToObject(form));
  if (!input.ok) return input.result;
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: input.data.password });
  if (error) {
    if (error.code === "same_password") return fail("VALIDATION", "Choose a password you haven't used here before.");
    if (error.code === "weak_password") return fail("VALIDATION", "Choose a stronger password.");
    if (error.code === "session_not_found" || error.status === 401) {
      return fail("UNAUTHENTICATED", "Your session or reset link has expired. Request a new reset link.");
    }
    if (error.code === "reauthentication_needed") return fail("FORBIDDEN", "For security, log out and in again, then change your password.");
    return fail("INTERNAL", "We couldn't change your password. Try again in a moment.");
  }
  redirect("/dashboard");
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}

export async function saveOnboarding(_prev: unknown, form: FormData): Promise<ActionResult<never>> {
  const user = await getCurrentUser();
  if (!user) return fail("UNAUTHENTICATED", "Your session has ended. Log in again.");
  const raw = formToObject(form);
  const input = parse(onboardingSchema, { ...raw, interests: ([] as unknown[]).concat(raw.interests ?? []) });
  if (!input.ok) return input.result;

  const supabase = await createClient();
  const { error } = await supabase
    .from("profile_private")
    .update({ interests: input.data.interests, weekly_goal_min: input.data.weeklyGoalMin, onboarded_at: new Date().toISOString() })
    .eq("user_id", user.id);
  if (error) return fromDbError(error);
  redirect("/dashboard");
}
