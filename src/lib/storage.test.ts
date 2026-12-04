import { beforeAll, describe, expect, it, vi } from "vitest";

let storage: typeof import("./storage");

beforeAll(async () => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon-key-with-more-than-20-chars");
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://krudex.test");
  storage = await import("./storage");
});

describe("formatBytes", () => {
  it.each([
    [0, "0 B"],
    [1023, "1023 B"],
    [1024, "1 KB"],
    [1536, "2 KB"],
    [500 * 1024, "500 KB"],
    [1024 * 1024, "1 MB"],
    [1.5 * 1024 * 1024, "1.5 MB"],
    [5 * 1024 * 1024, "5 MB"],
    [5.3 * 1024 * 1024, "5.3 MB"],
    [10 * 1024 * 1024, "10 MB"],
    [25 * 1024 * 1024, "25 MB"],
    [500 * 1024 * 1024, "500 MB"],
  ])("%i -> %s", (bytes, expected) => {
    expect(storage.formatBytes(bytes)).toBe(expected);
  });
});

describe("mimeLabels", () => {
  it("names file types plainly and merges the two zip types", () => {
    expect(storage.mimeLabels(storage.UPLOAD_RULES.resource.mime)).toBe("PDF, ZIP, PNG, JPG, WebP");
    expect(storage.mimeLabels(storage.UPLOAD_RULES.avatar.mime)).toBe("PNG, JPG, WebP");
  });
});

describe("UPLOAD_RULES", () => {
  it.each(["submission", "resource"] as const)("%s accepts both zip MIME types (browsers differ, notably on Windows)", (kind) => {
    const mime: readonly string[] = storage.UPLOAD_RULES[kind].mime;
    expect(mime).toContain("application/zip");
    expect(mime).toContain("application/x-zip-compressed");
  });

  it("video accepts mp4 and webm only", () => {
    expect(storage.UPLOAD_RULES.video.mime).toEqual(["video/mp4", "video/webm"]);
  });

  it("public images are limited to 5 MB and to image types", () => {
    for (const kind of ["cover", "avatar"] as const) {
      expect(storage.UPLOAD_RULES[kind].maxBytes).toBe(5 * 1024 * 1024);
      expect(storage.UPLOAD_RULES[kind].mime.every((m) => m.startsWith("image/"))).toBe(true);
    }
  });

  it("puts private uploads in private buckets", () => {
    expect(storage.UPLOAD_RULES.submission.bucket).toBe("submissions");
    expect(storage.UPLOAD_RULES.video.bucket).toBe("course-media");
  });
});

describe("publicUrl", () => {
  const base = "https://example.supabase.co/storage/v1/object/public";

  it("builds the public object URL", () => {
    expect(storage.publicUrl("covers", "course-1/cover.png")).toBe(`${base}/covers/course-1/cover.png`);
  });

  it("encodes spaces and special characters in each segment but keeps slashes", () => {
    expect(storage.publicUrl("avatars", "user 1/my photo #2.png")).toBe(`${base}/avatars/user%201/my%20photo%20%232.png`);
  });

  it("encodes unicode", () => {
    expect(storage.publicUrl("covers", "café/日本.png")).toBe(`${base}/covers/caf%C3%A9/%E6%97%A5%E6%9C%AC.png`);
  });

  it("does not let a path segment inject a query string", () => {
    const url = storage.publicUrl("covers", "a?b=1/100%.png");
    expect(url).not.toContain("?");
    expect(url.endsWith("a%3Fb%3D1/100%25.png")).toBe(true);
  });
});
