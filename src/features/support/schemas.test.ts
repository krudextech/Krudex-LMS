import { describe, expect, it } from "vitest";
import { contactSchema } from "./schemas";

const valid = { name: "Rosa Lindqvist", email: "rosa@example.com", topic: "course", message: "The second lesson will not open." };
const errorsFor = (change: Record<string, unknown>) => {
  const res = contactSchema.safeParse({ ...valid, ...change });
  return res.success ? [] : res.error.issues.map((i) => i.path.join("."));
};

describe("contactSchema", () => {
  it("accepts a complete message", () => expect(errorsFor({})).toEqual([]));
  it.each([
    ["name", "  "],
    ["email", "rosa@"],
    ["topic", ""],
    ["message", "   short   "],
    ["message", "x".repeat(4001)],
  ])("rejects a bad %s", (field, value) => expect(errorsFor({ [field]: value })).toEqual([field]));
});
