// Records the course animations as MP4 files in scripts/sample-media/, in the installed Chrome. No ffmpeg needed.
// Run: pnpm videos:dsa            all animations
//      pnpm videos:dsa stack dp   only these
//      pnpm videos:dsa --stills   one PNG per step in the folder given by STILLS_DIR, for checking the layout
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { chromium, type Browser } from "@playwright/test";
import { scenes } from "./scenes";
import type { Step } from "./types";

const OUT = new URL("../sample-media/", import.meta.url);
const args = process.argv.slice(2);
const stills = args.includes("--stills");
const names = args.filter((a) => !a.startsWith("--"));
const keys = names.length ? names : Object.keys(scenes);
const AT_ONCE = 4; // recording is real time; more pages at once starts dropping frames

/** Runs inside the page: draws and records one scene. */
async function perform({ title, steps, mode }: { title: string; steps: Step[]; mode: "video" | "stills" }): Promise<string[]> {
  type Tone = Step["nodes"][number]["tone"];
  const W = 1280, H = 720;
  const STAGE_DOWN = 50; // scenes draw between y = 120 and y = 560; this makes room for the captions above
  const FONT = "Avenir Next, Segoe UI, Helvetica, Arial, sans-serif";
  const tones: Record<Tone, { fill: string; line: string; text: string }> = {
    idle: { fill: "#161b22", line: "#5b6775", text: "#ededed" },
    active: { fill: "#0d3a5f", line: "#4a9ede", text: "#ffffff" },
    good: { fill: "#123d22", line: "#5bc783", text: "#ffffff" },
    bad: { fill: "#4a1a17", line: "#f07167", text: "#ffffff" },
    muted: { fill: "#0a0c0f", line: "#2a3038", text: "#8f98a3" },
    alt: { fill: "#3a2a0c", line: "#e8b04b", text: "#ffffff" },
  };
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
  const mix = (a: number, b: number, t: number) => a + (b - a) * t;
  const rgb = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const blend = (a: string, b: string, t: number) => `rgb(${rgb(a).map((v, i) => Math.round(mix(v, rgb(b)[i], t))).join(",")})`;
  const wrap = (text: string, max: number) => {
    const lines: string[] = [];
    let line = "";
    for (const word of text.split(" ")) {
      const next = line ? `${line} ${word}` : word;
      if (ctx.measureText(next).width > max && line) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    return [...lines, line];
  };

  type Drawn<T> = T & { alpha: number; was: T };
  function between<T extends { id: string }>(prev: T[], next: T[], t: number): Drawn<T>[] {
    const before = new Map(prev.map((p) => [p.id, p]));
    const now = new Set(next.map((n) => n.id));
    return [
      ...prev.filter((p) => !now.has(p.id)).map((p) => ({ ...p, alpha: 1 - t, was: p })),
      ...next.map((n) => ({ ...n, alpha: before.has(n.id) ? 1 : t, was: before.get(n.id) ?? n })),
    ];
  }

  function draw(prev: Step, step: Step, raw: number, overall: number) {
    const t = ease(Math.min(raw, 1));
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, W, H);
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.fillStyle = "#4a9ede";
    ctx.fillRect(48, 24, 6, 36);
    ctx.fillStyle = "#ededed";
    ctx.font = `600 30px ${FONT}`;
    ctx.fillText(title, 70, 43);

    // Captions sit above the picture: the player's controls would cover them at the bottom.
    const changed = prev.caption !== step.caption;
    ctx.globalAlpha = changed ? Math.min(1, raw * 2) : 1;
    ctx.fillStyle = "#ffffff";
    ctx.font = `500 29px ${FONT}`;
    wrap(step.caption, 1184).forEach((line, i) => ctx.fillText(line, 48, 98 + i * 38));
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.translate(0, STAGE_DOWN);

    const nodes = between(prev.nodes, step.nodes, t).map((n) => ({ ...n, x: mix(n.was.x, n.x, t), y: mix(n.was.y, n.y, t), w: mix(n.was.w, n.w, t), h: mix(n.was.h, n.h, t) }));
    const at = new Map(nodes.map((n) => [n.id, n]));
    for (const e of between(prev.edges ?? [], step.edges ?? [], t)) {
      const a = at.get(e.from);
      const b = at.get(e.to);
      if (!a || !b) continue;
      const angle = Math.atan2(b.y - a.y, b.x - a.x);
      const [ax, ay] = [a.x + (Math.cos(angle) * a.w) / 2, a.y + (Math.sin(angle) * a.h) / 2];
      const [bx, by] = [b.x - (Math.cos(angle) * b.w) / 2, b.y - (Math.sin(angle) * b.h) / 2];
      ctx.globalAlpha = Math.min(e.alpha, a.alpha, b.alpha);
      ctx.strokeStyle = ctx.fillStyle = blend(tones[e.was.tone].line, tones[e.tone].line, t);
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx - (e.arrow ? Math.cos(angle) * 12 : 0), by - (e.arrow ? Math.sin(angle) * 12 : 0));
      ctx.stroke();
      if (e.arrow) {
        ctx.beginPath();
        ctx.moveTo(bx, by);
        for (const turn of [2.6, -2.6]) ctx.lineTo(bx + Math.cos(angle + turn) * 20, by + Math.sin(angle + turn) * 20);
        ctx.fill();
      }
    }
    for (const n of nodes) {
      ctx.globalAlpha = n.alpha;
      ctx.fillStyle = blend(tones[n.was.tone].fill, tones[n.tone].fill, t);
      ctx.strokeStyle = blend(tones[n.was.tone].line, tones[n.tone].line, t);
      ctx.lineWidth = 3;
      ctx.beginPath();
      if (n.round) ctx.ellipse(n.x, n.y, n.w / 2, n.h / 2, 0, 0, Math.PI * 2);
      else ctx.roundRect(n.x - n.w / 2, n.y - n.h / 2, n.w, n.h, Math.min(10, n.w / 2, n.h / 2));
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = blend(tones[n.was.tone].text, tones[n.tone].text, t);
      ctx.textAlign = "center";
      ctx.font = `600 ${n.text.length > 3 ? 24 : 32}px ${FONT}`;
      ctx.fillText(t < 0.5 ? n.was.text : n.text, n.x, n.y + 2);
    }
    for (const l of between(prev.labels ?? [], step.labels ?? [], t)) {
      ctx.globalAlpha = l.alpha;
      ctx.fillStyle = l.tone === "idle" || l.tone === "muted" ? tones[l.tone].text : tones[l.tone].line;
      ctx.textAlign = l.align ?? "center";
      ctx.font = `600 ${l.size ?? 26}px ${FONT}`;
      ctx.fillText(t < 0.5 ? l.was.text : l.text, mix(l.was.x, l.x, t), mix(l.was.y, l.y, t));
    }

    ctx.restore();
    ctx.fillStyle = "#1a1f26";
    ctx.fillRect(0, H - 6, W, 6);
    ctx.fillStyle = "#4a9ede";
    ctx.fillRect(0, H - 6, W * overall, 6);
  }

  if (mode === "stills") {
    return steps.map((s, i) => {
      draw(s, s, 1, (i + 1) / steps.length);
      return canvas.toDataURL("image/png").split(",")[1];
    });
  }

  // Long enough to read the caption at a calm pace, with time to look at the picture.
  const holds = steps.map((s) => 1.5 + s.caption.split(" ").length * 0.27);
  const total = holds.reduce((a, b) => a + b, 0);
  const rec = new MediaRecorder(canvas.captureStream(30), { mimeType: "video/mp4;codecs=avc1.64001F", videoBitsPerSecond: 450_000 });
  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => chunks.push(e.data);
  draw(steps[0], steps[0], 1, 0);
  rec.start();
  const t0 = performance.now();
  await new Promise<void>((done) => {
    const frame = () => {
      const now = (performance.now() - t0) / 1000;
      let i = 0;
      let start = 0;
      while (i < steps.length - 1 && now >= start + holds[i]) start += holds[i++];
      draw(steps[Math.max(0, i - 1)], steps[i], i === 0 ? 1 : (now - start) / 0.7, Math.min(now / total, 1));
      if (now < total) requestAnimationFrame(frame);
      else done();
    };
    frame();
  });
  await new Promise((r) => {
    rec.onstop = r;
    rec.stop();
  });
  const bytes = new Uint8Array(await new Blob(chunks).arrayBuffer());
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return [btoa(bin)];
}

async function run(browser: Browser, key: string) {
  const scene = scenes[key];
  if (!scene) throw new Error(`No animation named ${key}. Known: ${Object.keys(scenes).join(", ")}`);
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await context.newPage();
  // tsx compiles with keepNames, which wraps functions in a helper the page does not have.
  await page.addInitScript("globalThis.__name = (f) => f");
  await page.goto("about:blank");
  const out = await page.evaluate(perform, { title: scene.title, steps: scene.build(), mode: stills ? ("stills" as const) : ("video" as const) });
  if (stills) {
    const dir = process.env.STILLS_DIR;
    if (!dir) throw new Error("Set STILLS_DIR to a folder for the images.");
    mkdirSync(dir, { recursive: true });
    out.forEach((b64, i) => writeFileSync(path.join(dir, `${key}-${String(i).padStart(2, "0")}.png`), Buffer.from(b64, "base64")));
    console.log(`${key}: ${out.length} stills`);
  } else {
    const file = Buffer.from(out[0], "base64");
    writeFileSync(new URL(`dsa-${key}.mp4`, OUT), file);
    console.log(`dsa-${key}.mp4  ${(file.length / 1e6).toFixed(1)} MB`);
  }
  await context.close();
}

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
const queue = [...keys];
await Promise.all(
  Array.from({ length: AT_ONCE }, async () => {
    for (let key = queue.shift(); key; key = queue.shift()) await run(browser, key);
  }),
);
await browser.close();
