// Generates the demo lesson videos in scripts/sample-media/ by recording a canvas in the installed Chrome.
// No downloads and no ffmpeg needed. Run once: node scripts/make-sample-videos.mjs
// (The seed uploads these files to Supabase Storage, so video lessons exercise the real private-file path.)
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const OUT = new URL("./sample-media/", import.meta.url);
const SECONDS = 20;
const SPECS = [
  { file: "sample-1.mp4", accent: "#4a9ede", label: "Sample lesson video A" },
  { file: "sample-2.mp4", accent: "#2b7bb4", label: "Sample lesson video B" },
  { file: "sample-3.mp4", accent: "#6fb3e6", label: "Sample lesson video C" },
  { file: "sample-4.mp4", accent: "#236899", label: "Sample lesson video D" },
];

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage();
await page.setContent("<html><body></body></html>");

for (const spec of SPECS) {
  const base64 = await page.evaluate(
    async ({ accent, label, seconds }) => {
      const W = 640, H = 360;
      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d");
      const rec = new MediaRecorder(canvas.captureStream(30), { mimeType: "video/mp4;codecs=avc1.42E01E", videoBitsPerSecond: 350_000 });
      const chunks = [];
      rec.ondataavailable = (e) => chunks.push(e.data);
      rec.start();
      const t0 = performance.now();
      await new Promise((done) => {
        const frame = () => {
          const t = (performance.now() - t0) / 1000;
          ctx.fillStyle = "#000000";
          ctx.fillRect(0, 0, W, H);
          ctx.strokeStyle = "#1a1a1a";
          for (let x = 0; x < W; x += 32) { ctx.beginPath(); ctx.moveTo(x + ((t * 8) % 32), 0); ctx.lineTo(x + ((t * 8) % 32), H); ctx.stroke(); }
          ctx.fillStyle = accent;
          ctx.fillRect(48, 120, 8, 96);
          ctx.fillStyle = "#fafafa";
          ctx.font = "600 34px Segoe UI, Arial, sans-serif";
          ctx.fillText("Krude", 72, 152);
          ctx.fillStyle = accent;
          ctx.fillText("X", 72 + ctx.measureText("Krude").width, 152);
          ctx.fillStyle = "#ededed";
          ctx.font = "20px Arial, sans-serif";
          ctx.fillText(label, 72, 186);
          ctx.fillStyle = "#8f8f8f";
          ctx.font = "15px Arial, sans-serif";
          ctx.fillText("Demo content. Instructors replace this in the Studio.", 72, 212);
          ctx.fillStyle = "#262626";
          ctx.fillRect(48, 300, W - 96, 6);
          ctx.fillStyle = accent;
          ctx.fillRect(48, 300, (W - 96) * Math.min(t / seconds, 1), 6);
          ctx.fillStyle = "#ededed";
          ctx.font = "14px Consolas, monospace";
          ctx.fillText(`0:${String(Math.floor(t)).padStart(2, "0")} / 0:${seconds}`, 48, 330);
          if (t < seconds) requestAnimationFrame(frame);
          else done();
        };
        frame();
      });
      rec.stop();
      await new Promise((r) => (rec.onstop = r));
      const bytes = new Uint8Array(await new Blob(chunks).arrayBuffer());
      let bin = "";
      for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      return btoa(bin);
    },
    { ...spec, seconds: SECONDS },
  );
  writeFileSync(new URL(spec.file, OUT), Buffer.from(base64, "base64"));
  console.log(`wrote scripts/sample-media/${spec.file} (${Math.round((base64.length * 3) / 4 / 1024)} KB)`);
}
await browser.close();
