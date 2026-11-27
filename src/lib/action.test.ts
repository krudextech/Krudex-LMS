import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { fail, formToObject, fromDbError, ok, parse } from "./action";

describe("parse", () => {
  const schema = z.object({ email: z.email("Bad email."), age: z.number().min(18, "Too young.") });

  it("returns the parsed data on success", () => {
    const res = parse(schema, { email: "a@b.co", age: 20 });
    expect(res).toEqual({ ok: true, data: { email: "a@b.co", age: 20 } });
  });

  it("returns a VALIDATION result with messages per field on failure", () => {
    const res = parse(schema, { email: "nope", age: 3 });
    expect(res.ok).toBe(false);
    if (res.ok) return;
    expect(res.result).toEqual(
      fail("VALIDATION", "Check the highlighted fields and try again.", { email: ["Bad email."], age: ["Too young."] }),
    );
  });

  it("only lists the fields that failed", () => {
    const res = parse(schema, { email: "a@b.co", age: 3 });
    if (res.ok) throw new Error("expected failure");
    if (res.result.ok) throw new Error("expected error result");
    expect(Object.keys(res.result.error.fieldErrors ?? {})).toEqual(["age"]);
  });

  it("fails (rather than throws) on non-object input", () => {
    expect(parse(schema, null).ok).toBe(false);
  });
});

describe("ok / fail", () => {
  it("build the discriminated result", () => {
    expect(ok(5)).toEqual({ ok: true, data: 5 });
    expect(fail("NOT_FOUND", "gone")).toMatchObject({ ok: false, error: { code: "NOT_FOUND", message: "gone" } });
  });
});

describe("formToObject", () => {
  it("returns single values as strings and repeated keys as arrays", () => {
    const f = new FormData();
    f.append("title", "Hello");
    f.append("interests", "a");
    f.append("interests", "b");
    f.append("interests", "c");
    expect(formToObject(f)).toEqual({ title: "Hello", interests: ["a", "b", "c"] });
  });

  it("returns an empty object for an empty form", () => {
    expect(formToObject(new FormData())).toEqual({});
  });
});

describe("fromDbError", () => {
  afterEach(() => vi.restoreAllMocks());

  const errorOf = (r: ReturnType<typeof fromDbError>) => {
    if (r.ok) throw new Error("expected an error result");
    return r.error;
  };

  describe("our own SQL messages pass through", () => {
    it.each([
      ["28000", "UNAUTHENTICATED", "Sign in to continue"],
      ["42501", "FORBIDDEN", "You can only edit quizzes in your own courses"],
      ["P0001", "CONFLICT", "You are already enrolled in this course"],
      ["P0002", "NOT_FOUND", "Quiz not found"],
      ["23514", "VALIDATION", "Question 2 allows only one correct answer"],
    ])("%s -> %s", (code, expectedCode, message) => {
      expect(errorOf(fromDbError({ code, message }))).toMatchObject({ code: expectedCode, message });
    });
  });

  describe("Postgres system messages are never shown", () => {
    it("42501 row-level security", () => {
      const e = errorOf(fromDbError({ code: "42501", message: 'new row violates row-level security policy for table "enrollments"' }));
      expect(e.code).toBe("FORBIDDEN");
      expect(e.message).toBe("You don't have permission to do that.");
      expect(e.message).not.toMatch(/row-level|enrollments/);
    });

    it("42501 permission denied", () => {
      const e = errorOf(fromDbError({ code: "42501", message: "permission denied for table profiles" }));
      expect(e).toMatchObject({ code: "FORBIDDEN", message: "You don't have permission to do that." });
    });

    it("23514 check constraint", () => {
      const e = errorOf(
        fromDbError({ code: "23514", message: 'new row for relation "lessons" violates check constraint "lessons_pass_score_check"' }),
      );
      expect(e.code).toBe("VALIDATION");
      expect(e.message).toBe("Some of the information isn't valid. Check it and try again.");
    });
  });

  it("maps unique violations to CONFLICT with the default message", () => {
    expect(errorOf(fromDbError({ code: "23505", message: 'duplicate key value violates unique constraint "courses_slug_key"' }))).toMatchObject({
      code: "CONFLICT",
      message: "That already exists.",
    });
  });

  it("maps unique violations to CONFLICT with a custom message", () => {
    const e = errorOf(fromDbError({ code: "23505", message: "duplicate key" }, "That URL is taken."));
    expect(e).toMatchObject({ code: "CONFLICT", message: "That URL is taken." });
    expect(e.message).not.toMatch(/duplicate key/);
  });

  it.each(["23503", "22P02"])("maps %s to VALIDATION with a generic message", (code) => {
    const e = errorOf(fromDbError({ code, message: 'invalid input syntax for type uuid: "x"' }));
    expect(e).toMatchObject({ code: "VALIDATION", message: "Some of the information isn't valid. Check it and try again." });
  });

  it("maps PGRST116 (no rows) to NOT_FOUND", () => {
    expect(errorOf(fromDbError({ code: "PGRST116", message: "JSON object requested, multiple (or no) rows returned" }))).toMatchObject({
      code: "NOT_FOUND",
      message: "We couldn't find that. It may have been removed.",
    });
  });

  it("returns INTERNAL with a quotable ref for unknown errors, and logs the same ref", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const e = errorOf(fromDbError({ code: "XX000", message: "boom internal detail" }));
    expect(e.code).toBe("INTERNAL");
    const ref = /\(ref ([0-9a-f]{8})\)/.exec(e.message)?.[1];
    expect(ref).toBeDefined();
    expect(e.message).not.toContain("boom internal detail");

    expect(spy).toHaveBeenCalledTimes(1);
    expect(String(spy.mock.calls[0][0])).toContain(ref);
    expect(String(spy.mock.calls[0][0])).toContain("XX000");
  });

  it("handles errors without a code as INTERNAL", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(errorOf(fromDbError({ message: "network down" })).code).toBe("INTERNAL");
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it("logs only the code and message, not other fields on the error object", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const noisy = { code: "XX000", message: "boom", details: "user email jane@example.com", hint: "secret-token-123" };
    fromDbError(noisy);
    const logged = spy.mock.calls.flat().map((a) => (typeof a === "string" ? a : JSON.stringify(a))).join(" ");
    expect(logged).not.toContain("jane@example.com");
    expect(logged).not.toContain("secret-token-123");
  });

  it("gives different refs to different failures", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const a = errorOf(fromDbError({ code: "XX000", message: "a" })).message;
    const b = errorOf(fromDbError({ code: "XX000", message: "b" })).message;
    expect(a).not.toBe(b);
  });
});
