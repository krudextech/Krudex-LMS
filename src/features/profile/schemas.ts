import { z } from "zod";

export const profileSchema = z.object({
  fullName: z.string().trim().min(1, "Enter your name.").max(120, "Keep your name under 120 characters."),
  bio: z.string().trim().max(1000, "Keep your bio under 1,000 characters."),
});

export type ProfileInput = z.input<typeof profileSchema>;
