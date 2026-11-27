import { z } from "zod";

const isHttpUrl = (v: string) => {
  if (!/^https?:\/\//i.test(v)) return false;
  try {
    new URL(v);
    return true;
  } catch {
    return false;
  }
};

export const applicationSchema = z.object({
  headline: z.string().trim().min(3, "Write a headline of at least 3 characters.").max(120, "Keep the headline under 120 characters."),
  expertise: z
    .string()
    .trim()
    .min(10, "Tell us a little more: at least 10 characters.")
    .max(2000, "Keep this under 2,000 characters."),
  sampleUrl: z
    .string()
    .trim()
    .max(500, "That link is too long.")
    .refine((v) => v === "" || isHttpUrl(v), "Enter a full link that starts with http:// or https://."),
});

export type ApplicationInput = z.input<typeof applicationSchema>;
