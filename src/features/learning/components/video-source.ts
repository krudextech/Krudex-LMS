export type VideoSource =
  | { kind: "file" }
  | { kind: "direct"; url: string }
  | { kind: "embed"; url: string; provider: "YouTube" | "Vimeo" }
  | { kind: "link"; url: string }
  | { kind: "none" };

const YOUTUBE_ID = /^[\w-]{11}$/;
const YOUTUBE_HOSTS = new Set(["youtube.com", "m.youtube.com", "youtube-nocookie.com"]);

/** Decides how a video lesson is played: our own file, a direct .mp4/.webm, a YouTube/Vimeo embed, or just a link. */
export function videoSource(content: { videoUrl: string | null; hasVideoFile: boolean }): VideoSource {
  if (content.hasVideoFile) return { kind: "file" };
  const raw = content.videoUrl?.trim();
  if (!raw) return { kind: "none" };

  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return { kind: "none" };
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return { kind: "none" };
  if (/\.(mp4|webm)$/i.test(url.pathname)) return { kind: "direct", url: url.href };

  const host = url.hostname.replace(/^www\./, "");
  const parts = url.pathname.split("/").filter(Boolean);

  let youtubeId: string | undefined;
  if (YOUTUBE_HOSTS.has(host)) {
    youtubeId = parts[0] === "embed" || parts[0] === "shorts" || parts[0] === "live" ? parts[1] : (url.searchParams.get("v") ?? undefined);
  } else if (host === "youtu.be") {
    youtubeId = parts[0];
  }
  if (youtubeId && YOUTUBE_ID.test(youtubeId)) {
    return { kind: "embed", provider: "YouTube", url: `https://www.youtube-nocookie.com/embed/${youtubeId}` };
  }

  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const id = [...parts].reverse().find((p) => /^\d+$/.test(p));
    if (id) return { kind: "embed", provider: "Vimeo", url: `https://player.vimeo.com/video/${id}` };
  }
  return { kind: "link", url: url.href };
}
