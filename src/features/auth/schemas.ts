import { z } from "zod";

// Trim and lowercase before checking the format, so "  Name@Example.com " is accepted.
const email = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address, like name@example.com."));
const password = z.string().min(8, "Use at least 8 characters.").max(72, "Use at most 72 characters.");

export const signUpSchema = z.object({
  fullName: z.string().trim().min(1, "Enter your name.").max(120, "Keep your name under 120 characters."),
  email,
  password,
  next: z.string().optional(),
});

export const signInSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password."),
  next: z.string().optional(),
});

export const emailOnlySchema = z.object({ email, next: z.string().optional() });

export const newPasswordSchema = z
  .object({ password, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "The passwords don't match." });

export const onboardingSchema = z.object({
  interests: z.array(z.uuid()).min(1, "Pick at least one topic.").max(6),
  weeklyGoalMin: z.coerce.number().refine((n) => [30, 60, 120, 180].includes(n), "Pick a weekly goal."),
});
