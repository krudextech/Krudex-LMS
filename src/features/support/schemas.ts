import { z } from "zod";

/** Mirrors the check on support_messages.topic. */
export const SUPPORT_TOPICS = {
  account: "My account",
  course: "A course or lesson",
  certificate: "A certificate",
  teaching: "Teaching on Krudex",
  organisation: "Krudex for a team or college",
  other: "Something else",
} as const;

export type SupportTopic = keyof typeof SUPPORT_TOPICS;

export const contactSchema = z.object({
  name: z.string().trim().min(1, "Enter your name.").max(120, "Keep your name under 120 characters."),
  email: z.email("Enter an email address like name@example.com.").max(254, "That email address is too long."),
  topic: z.enum(Object.keys(SUPPORT_TOPICS) as [SupportTopic, ...SupportTopic[]], "Choose what this is about."),
  message: z.string().trim().min(10, "Tell us a little more: at least 10 characters.").max(4000, "Keep your message under 4,000 characters."),
  /** Hidden from people; only bots fill it in. */
  website: z.string().optional().default(""),
});

export type ContactInput = z.input<typeof contactSchema>;
