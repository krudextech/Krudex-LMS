/**
 * The Postgres query for what someone typed. Every word matches from its start, so "typesc" finds TypeScript while it is
 * still being typed. Quotes, a leading minus and "or" keep their usual search-engine meaning, which matches whole words.
 */
export function toSearchQuery(q: string): { query: string; type?: "websearch" } {
  const words = q.match(/[\p{L}\p{N}]+/gu);
  if (!words || /"|(^|\s)-|\bor\b/i.test(q)) return { query: q, type: "websearch" };
  return { query: words.map((word) => `${word}:*`).join(" & ") };
}
