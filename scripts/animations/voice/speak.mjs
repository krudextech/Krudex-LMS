// Turns sentences into WAV files with Kokoro (Apache 2.0), on this machine. The model downloads once.
// Input on stdin: JSON array of { text, file }. Called by ../record.mts; see AGENTS.md for setup.
import { KokoroTTS } from "kokoro-js";

const VOICE = "af_heart";
const chunks = [];
for await (const c of process.stdin) chunks.push(c);
const jobs = JSON.parse(Buffer.concat(chunks).toString("utf8"));

const tts = await KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", { dtype: "fp32", device: "cpu" });
for (const [i, { text, file }] of jobs.entries()) {
  const audio = await tts.generate(text, { voice: VOICE });
  await audio.save(file);
  if ((i + 1) % 25 === 0 || i + 1 === jobs.length) console.log(`voice: ${i + 1} of ${jobs.length}`);
}
