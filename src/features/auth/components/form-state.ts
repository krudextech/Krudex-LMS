import type { ActionResult } from "@/lib/action";

export type FormState<T = never> = ActionResult<T> | null;

export function fieldError(state: FormState<unknown>, name: string): string | undefined {
  return state && !state.ok ? state.error.fieldErrors?.[name]?.[0] : undefined;
}

/** The form-level message. Hidden when per-field messages already say what to fix. */
export function formError(state: FormState<unknown>): string | undefined {
  if (!state || state.ok) return undefined;
  return Object.keys(state.error.fieldErrors ?? {}).length > 0 ? undefined : state.error.message;
}
