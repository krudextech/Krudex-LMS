import { describe, expect, it } from "vitest";
import { isProtected, safeNext } from "./paths";

describe("isProtected", () => {
  it.each(["/studio", "/studio/courses/1", "/dashboard", "/learn/sql/lesson", "/teach/apply", "/admin/users"])("protects %s", (p) => {
    expect(isProtected(p)).toBe(true);
  });

  it.each(["/", "/studios", "/studio-x", "/dashboards", "/courses", "/teach", "/login", "/learning", "/Studio"])(
    "does not protect %s (exact prefix match only)",
    (p) => {
      expect(isProtected(p)).toBe(false);
    },
  );
});

describe("safeNext", () => {
  it.each(["/dashboard?x=1", "/learn/sql/lesson-1", "/", "/a#frag"])("accepts %s", (p) => {
    expect(safeNext(p)).toBe(p);
  });

  it.each([
    "https://evil.com",
    "http://evil.com/dashboard",
    "//evil.com",
    "//evil.com/path",
    "/\\evil.com",
    "javascript:alert(1)",
    "dashboard",
    "",
  ])("rejects %j", (p) => {
    expect(safeNext(p)).toBe("/dashboard");
  });

  it.each([undefined, null, 42, {}, ["/dashboard"], true])("rejects non-string %j", (v) => {
    expect(safeNext(v)).toBe("/dashboard");
  });

  it("uses the supplied fallback", () => {
    expect(safeNext("//evil.com", "/home")).toBe("/home");
    expect(safeNext(undefined, "/home")).toBe("/home");
  });
});
