import { describe, expect, it } from "vitest";
import { newPasswordSchema, onboardingSchema, signInSchema, signUpSchema } from "./schemas";

const UUID_A = "123e4567-e89b-42d3-a456-426614174000";
const UUID_B = "223e4567-e89b-42d3-a456-426614174001";

describe("signUpSchema", () => {
  const valid = { fullName: "Priya Raman", email: "priya@example.com", password: "correct horse" };

  it("accepts a valid sign-up", () => {
    expect(signUpSchema.parse(valid)).toMatchObject(valid);
  });

  it("trims and lowercases the email", () => {
    const res = signUpSchema.safeParse({ ...valid, email: "  Priya.Raman@Example.COM  " });
    expect(res.success).toBe(true);
    if (res.success) expect(res.data.email).toBe("priya.raman@example.com");
  });

  it("lowercases the email", () => {
    expect(signUpSchema.parse({ ...valid, email: "PRIYA@EXAMPLE.COM" }).email).toBe("priya@example.com");
  });

  it("rejects a malformed email", () => {
    expect(signUpSchema.safeParse({ ...valid, email: "not-an-email" }).success).toBe(false);
  });

  it.each([
    [7, false],
    [8, true],
    [72, true],
    [73, false],
  ])("password of %i characters -> valid: %s", (len, expected) => {
    expect(signUpSchema.safeParse({ ...valid, password: "x".repeat(len) }).success).toBe(expected);
  });

  it("requires a name and trims it", () => {
    expect(signUpSchema.safeParse({ ...valid, fullName: "   " }).success).toBe(false);
    expect(signUpSchema.safeParse({ ...valid, fullName: "" }).success).toBe(false);
    expect(signUpSchema.parse({ ...valid, fullName: "  Priya  " }).fullName).toBe("Priya");
  });

  it("limits the name to 120 characters", () => {
    expect(signUpSchema.safeParse({ ...valid, fullName: "n".repeat(121) }).success).toBe(false);
  });
});

describe("signInSchema", () => {
  it("only requires a non-empty password (no length rules at sign-in)", () => {
    expect(signInSchema.safeParse({ email: "a@b.co", password: "x" }).success).toBe(true);
    expect(signInSchema.safeParse({ email: "a@b.co", password: "" }).success).toBe(false);
  });
});

describe("newPasswordSchema", () => {
  it("accepts matching passwords", () => {
    expect(newPasswordSchema.safeParse({ password: "longenough", confirm: "longenough" }).success).toBe(true);
  });

  it("reports a mismatch on the confirm field", () => {
    const res = newPasswordSchema.safeParse({ password: "longenough", confirm: "different1" });
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.error.issues).toHaveLength(1);
      expect(res.error.issues[0].path).toEqual(["confirm"]);
      expect(res.error.issues[0].message).toBe("The passwords don't match.");
    }
  });

  it("rejects a too-short password", () => {
    expect(newPasswordSchema.safeParse({ password: "short", confirm: "short" }).success).toBe(false);
  });
});

describe("onboardingSchema", () => {
  it("accepts interests and a goal", () => {
    expect(onboardingSchema.parse({ interests: [UUID_A, UUID_B], weeklyGoalMin: 60 })).toEqual({
      interests: [UUID_A, UUID_B],
      weeklyGoalMin: 60,
    });
  });

  it("coerces a goal sent as a form string", () => {
    expect(onboardingSchema.parse({ interests: [UUID_A], weeklyGoalMin: "60" }).weeklyGoalMin).toBe(60);
  });

  it.each([30, 60, 120, 180])("accepts goal %i", (g) => {
    expect(onboardingSchema.safeParse({ interests: [UUID_A], weeklyGoalMin: g }).success).toBe(true);
  });

  it.each([0, 45, 90, 181, -30, "abc", ""])("rejects goal %j", (g) => {
    expect(onboardingSchema.safeParse({ interests: [UUID_A], weeklyGoalMin: g }).success).toBe(false);
  });

  it("needs at least one interest", () => {
    const res = onboardingSchema.safeParse({ interests: [], weeklyGoalMin: 60 });
    expect(res.success).toBe(false);
    if (!res.success) expect(res.error.issues[0].message).toBe("Pick at least one topic.");
  });

  it("allows at most 6 interests", () => {
    const six = Array.from({ length: 6 }, (_, i) => `123e4567-e89b-42d3-a456-42661417400${i}`);
    expect(onboardingSchema.safeParse({ interests: six, weeklyGoalMin: 30 }).success).toBe(true);
    expect(onboardingSchema.safeParse({ interests: [...six, UUID_B], weeklyGoalMin: 30 }).success).toBe(false);
  });

  it("rejects interests that are not uuids", () => {
    expect(onboardingSchema.safeParse({ interests: ["data"], weeklyGoalMin: 30 }).success).toBe(false);
  });
});
