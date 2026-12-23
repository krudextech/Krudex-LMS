"""Speaks sentences with an Indian English voice (Svara TTS v1) on an Apple silicon Mac.

Reads [{"text", "speech", "file"}] from standard input and writes one WAV file each. Every clip is transcribed again and
compared with the text; a clip that doesn't match, or that sounds like another speaker, is spoken again with another seed.
Setup is described in AGENTS.md, section 3.
"""
import difflib, json, os, sys, tempfile, unicodedata

import mlx.core as mx
import mlx_whisper
import numpy as np
import soundfile as sf
from huggingface_hub import snapshot_download
from mlx_audio.tts.utils import load_model

VOICE = "English (Indian) (Female)"
USUAL_PITCH = 215  # Hz, the middle of this voice
TRIES = 4


def recogniser():
    """mlx_whisper looks for weights.safetensors, which this model names differently."""
    source = snapshot_download("mlx-community/whisper-large-v3-turbo-fp16")
    folder = tempfile.mkdtemp()
    os.symlink(f"{source}/config.json", f"{folder}/config.json")
    os.symlink(f"{source}/model.safetensors", f"{folder}/weights.safetensors")
    return folder


def letters(text):
    return "".join(c for c in unicodedata.normalize("NFKC", text.lower()) if unicodedata.category(c)[0] in "LN")


def pitch(audio, rate):
    found, size = [], int(rate * 0.04)
    for i in range(0, len(audio) - size, size):
        part = audio[i : i + size] - audio[i : i + size].mean()
        if (part * part).mean() < 1e-4:
            continue
        same = np.correlate(part, part, "full")[size - 1 :]
        low, high = int(rate / 400), int(rate / 80)
        peak = low + same[low:high].argmax()
        if same[peak] > 0.5 * same[0]:
            found.append(rate / peak)
    return float(np.median(found)) if found else USUAL_PITCH


def trimmed(audio):
    """Without silence at the ends, and equally loud for every sentence."""
    loud = np.where(abs(audio) > 0.02 * abs(audio).max())[0]
    audio = audio[max(0, loud[0] - 1200) : loud[-1] + 2400]
    return audio * min(0.08 / np.sqrt((audio * audio).mean()), 0.9 / abs(audio).max())


jobs = json.load(sys.stdin)
model = load_model("mlx-community/svara-tts-v1-8bit")
rate = model.sample_rate
whisper = recogniser()
for n, job in enumerate(jobs):
    best = None
    for attempt in range(TRIES):
        mx.random.seed(11 + attempt)
        parts = model.generate(text=job["speech"], voice=VOICE, temperature=0.45, top_p=0.9, top_k=40, repetition_penalty=1.1, max_tokens=1600)
        audio = trimmed(np.concatenate([np.asarray(p.audio).reshape(-1) for p in parts]))
        at16k = np.interp(np.arange(0, len(audio), rate / 16000), np.arange(len(audio)), audio).astype(np.float32)
        heard = mlx_whisper.transcribe(at16k, path_or_hf_repo=whisper, language="en")["text"].strip()
        match = max(difflib.SequenceMatcher(None, letters(t), letters(heard)).ratio() for t in (job["speech"], job["text"]))
        drift = abs(np.log2(pitch(audio, rate) / USUAL_PITCH))
        if best is None or match - drift / 2 > best[0]:
            best = (match - drift / 2, audio, match, heard)
        if match > 0.9 and drift < 0.22:
            break
    _, audio, match, heard = best
    sf.write(job["file"], audio, rate)
    check = "" if match > 0.9 else f"  CHECK: {job['text']!r} was heard as {heard!r}"
    print(f"{n + 1}/{len(jobs)}  {len(audio) / rate:.1f}s  match {match:.2f}  tries {attempt + 1}{check}", flush=True)
