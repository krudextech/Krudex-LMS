import { z } from "zod";

export type ActionErrorCode =
  | "VALIDATION"
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "RATE_LIMITED"
  | "INTERNAL";

export type ActionError = {
  code: ActionErrorCode;
  /** Shown to the user; says what went wrong and how to fix it. */
  message: string;
  fieldErrors?: Record<string, string[]>;
};

export type ActionResult<T = null> = { ok: true; data: T } | { ok: false; error: ActionError };

export const ok = <T>(data: T): ActionResult<T> => ({ ok: true, data });

export const fail = (code: ActionErrorCode, message: string, fieldErrors?: Record<string, string[]>): ActionResult<never> => ({
  ok: false,
  error: { code, message, fieldErrors },
});

/** Parses input with a Zod schema; on failure returns a VALIDATION result with per-field messages. */
export function parse<S extends z.ZodType>(
  schema: S,
  input: unknown,
): { ok: true; data: z.infer<S> } | { ok: false; result: ActionResult<never> } {
  const res = schema.safeParse(input);
  if (res.success) return { ok: true, data: res.data };
  const fieldErrors = z.flattenError(res.error).fieldErrors as Record<string, string[]>;
  return { ok: false, result: fail("VALIDATION", "Check the highlighted fields and try again.", fieldErrors) };
}

/** Turns a FormData into a plain object; repeated keys become arrays. */
export function formToObject(form: FormData): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of new Set(form.keys())) {
    const all = form.getAll(key);
    out[key] = all.length > 1 ? all : all[0];
  }
  return out;
}

// Codes raised by our own SQL (`raise exception '...' using errcode = ...`) carry user-facing messages.
const CUSTOM_CODES: Record<string, ActionErrorCode> = {
  "28000": "UNAUTHENTICATED",
  "42501": "FORBIDDEN",
  P0001: "CONFLICT",
  P0002: "NOT_FOUND",
  "23514": "VALIDATION",
};
// Postgres's own messages for those codes are technical; never show them.
const SYSTEM_MESSAGE = /row-level security|permission denied|violates|constraint|relation |column |syntax|function /i;

/**
 * Maps a Supabase/Postgres error to an ActionResult. Our own SQL messages pass through; anything unexpected is
 * logged with a reference the user can quote, and shown as a generic message.
 */
export function fromDbError(error: { code?: string; message: string }, conflictMessage = "That already exists."): ActionResult<never> {
  const code = error.code ?? "";
  if (code in CUSTOM_CODES && !SYSTEM_MESSAGE.test(error.message)) {
    return fail(CUSTOM_CODES[code], error.message);
  }
  if (code === "42501") return fail("FORBIDDEN", "You don't have permission to do that.");
  if (code === "23505") return fail("CONFLICT", conflictMessage);
  if (code === "23503" || code === "23514" || code === "22P02") {
    return fail("VALIDATION", "Some of the information isn't valid. Check it and try again.");
  }
  if (code === "PGRST116") return fail("NOT_FOUND", "We couldn't find that. It may have been removed.");
  const ref = crypto.randomUUID().slice(0, 8);
  console.error(`[action ${ref}] ${code} ${error.message}`);
  return fail("INTERNAL", `Something went wrong on our side. Try again in a moment (ref ${ref}).`);
}
