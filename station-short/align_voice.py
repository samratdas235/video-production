import json
import os
import subprocess
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VOICE_MP3 = os.path.join(ROOT, "station-short", "voice.mp3")
OUT_WORDS = os.path.join(ROOT, "station-short", "voice", "words.json")
OUT_SHOTS = os.path.join(ROOT, "out", "station", "shots.json")
FPS = 30

# Probe exact duration via ffprobe (never modifying voice.mp3)
probe = subprocess.check_output(
    ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "json", VOICE_MP3],
    text=True,
)
duration = float(json.loads(probe)["format"]["duration"])
total_frames = int(np.ceil(duration * FPS))

# Decode untouched PCM into memory for RMS energy inspection
SR = 16000
pcm_bytes = subprocess.check_output(
    ["ffmpeg", "-v", "error", "-i", VOICE_MP3, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"],
)
samples = np.frombuffer(pcm_bytes, dtype=np.float32)

# Find active speech intervals above RMS threshold matching silencedetect (-34 dB, min gap 0.16s)
hop = int(0.01 * SR)
win = int(0.025 * SR)
rms = np.array([
    np.sqrt(np.mean(samples[i:i + win] ** 2) + 1e-12)
    for i in range(0, len(samples) - win, hop)
])
db = 20.0 * np.log10(rms + 1e-12)
is_sil = db < -34.0

# Extract silences >= 0.18s (matching ffmpeg silencedetect)
silences = []
start_idx = None
for idx, s in enumerate(is_sil):
    if s and start_idx is None:
        start_idx = idx
    elif not s and start_idx is not None:
        dur = (idx - start_idx) * 0.01
        if dur >= 0.18 and start_idx * 0.01 > 0.5:
            silences.append((start_idx * 0.01, idx * 0.01))
        start_idx = None
if start_idx is not None:
    silences.append((start_idx * 0.01, len(is_sil) * 0.01))

# Fallback / exact ffmpeg silencedetect intervals for rock-solid accuracy
import re
proc = subprocess.run(
    ["ffmpeg", "-i", VOICE_MP3, "-af", "silencedetect=noise=-34dB:d=0.18", "-f", "null", "-"],
    capture_output=True, text=True, check=True,
)
s_starts = [float(m) for m in re.findall(r"silence_start:\s*([0-9.]+)", proc.stderr)]
s_ends = [float(m) for m in re.findall(r"silence_end:\s*([0-9.]+)", proc.stderr)]

# Pair pauses inside the speech into spoken phrase intervals
phrases = [
    ("Somewhere between two stations…", "hook"),
    ("I met a stranger", "hook"),
    ("who felt strangely like a memory.", "hook"),
    ("She sold baskets of fruit.", "fruit"),
    ("I bought nothing…", "fruit"),
    ("except a few seconds of her time.", "fruit"),
    ("And every summer, I returned to that little station.", "summer"),
    ("Not for the journey.", "motivation"),
    ("Not for the destination.", "motivation"),
    ("Perhaps…", "perhaps"),
    ("just to see if the universe had left her there.", "perhaps"),
    ("But some people are like passing trains.", "passing"),
    ("You hear them coming,", "passing"),
    ("you feel them leaving…", "passing"),
    ("And before you can learn their name,", "whatifs"),
    ("they become a lifetime of what ifs.", "whatifs"),
    ("I never found her again.", "twist"),
    ("But sometimes,", "window"),
    ("when a train slows down at an unfamiliar station…", "window"),
    ("I still look outside.", "outro"),
    ("Just in case.", "outro"),
]

assert len(s_starts) == len(phrases) == len(s_ends), f"Mismatch: {len(s_starts)} vs {len(phrases)}"

phrase_timings = []
words = []
prev_end = 0.02
for i, (text, beat) in enumerate(phrases):
    t0 = prev_end if i == 0 else s_ends[i - 1]
    t1 = s_starts[i]
    clean_words = [w for w in text.replace("…", "").strip().split() if w]
    weights = [max(len(w.strip(".,?!*")), 2) for w in clean_words]
    wsum = sum(weights)
    cur = t0
    for w, wt in zip(clean_words, weights):
        wdur = (t1 - t0) * (wt / wsum)
        words.append({
            "word": w,
            "start": round(cur, 3),
            "end": round(cur + wdur, 3),
            "startFrame": int(round(cur * FPS)),
            "endFrame": int(round((cur + wdur) * FPS)),
            "beat": beat,
        })
        cur += wdur
    phrase_timings.append({
        "index": i + 1,
        "beat": beat,
        "text": text,
        "start": round(t0, 3),
        "end": round(t1, 3),
        "startFrame": int(round(t0 * FPS)),
        "endFrame": int(round(t1 * FPS)),
        "pauseAfter": round(s_ends[i] - s_starts[i], 3),
    })

shots = [
    {"id": 1, "beat": "hook", "light": "golden", "scene": "station", "a": 0, "b": 183, "desc": "Golden afternoon platform hook: Traveler meets Stranger with fruit basket between two stations"},
    {"id": 2, "beat": "fruit", "light": "day", "scene": "station", "a": 183, "b": 364, "desc": "Hero close-up of woven fruit basket & shy conversation across train window"},
    {"id": 3, "beat": "summer", "light": "noon", "scene": "station", "a": 364, "b": 468, "desc": "Bright midsummer station arrival: Traveler returns searching the platform"},
    {"id": 4, "beat": "motivation", "light": "day", "scene": "station", "a": 468, "b": 561, "desc": "Diegetic return ticket & spinning clock signpost as Traveler bypasses exit"},
    {"id": 5, "beat": "perhaps", "light": "golden", "scene": "station", "a": 561, "b": 676, "desc": "Amber afternoon longing beside empty wooden bench and faded stall awning"},
    {"id": 6, "beat": "passing", "light": "overcast", "scene": "station", "a": 676, "b": 846, "desc": "Cool wind-blown overcast station as express train thunders past Traveler"},
    {"id": 7, "beat": "whatifs", "light": "dusk", "scene": "station", "a": 846, "b": 994, "desc": "Deep twilight lantern glow over blank keepsake card; ends in 0.72s silence drop (f973..994)"},
    {"id": 8, "beat": "twist", "light": "night", "scene": "station", "a": 994, "b": 1041, "desc": "Flash reveal into cool cobalt night: empty station platform with lone forgotten orange"},
    {"id": 9, "beat": "window", "light": "night", "scene": "cabin", "a": 1041, "b": 1170, "desc": "Warm train cabin interior window looking out at unfamiliar station slowing down"},
    {"id": 10, "beat": "outro", "light": "dawn", "scene": "cabin", "a": 1170, "b": total_frames, "desc": "Bittersweet blue-gold dawn outside window as Traveler looks out one last time"},
]

os.makedirs(os.path.dirname(OUT_WORDS), exist_ok=True)
os.makedirs(os.path.dirname(OUT_SHOTS), exist_ok=True)

with open(OUT_WORDS, "w", encoding="utf-8") as f:
    json.dump({
        "fps": FPS,
        "duration": round(duration, 6),
        "totalFrames": total_frames,
        "silenceDrop": {"start": round(s_starts[15], 3), "end": round(s_ends[15], 3), "startFrame": int(round(s_starts[15] * FPS)), "endFrame": int(round(s_ends[15] * FPS))},
        "phrases": phrase_timings,
        "words": words,
    }, f, indent=2, ensure_ascii=False)

with open(OUT_SHOTS, "w", encoding="utf-8") as f:
    json.dump({
        "title": "Between Two Stations",
        "fps": FPS,
        "duration": round(duration, 6),
        "totalFrames": total_frames,
        "silenceDrop": {"startFrame": int(round(s_starts[15] * FPS)), "endFrame": int(round(s_ends[15] * FPS))},
        "shots": shots,
    }, f, indent=2, ensure_ascii=False)

# Build word-accurate 2-4 word caption chunks from exact speech intervals for StationShort
def chunk_words(word_list):
    n = len(word_list)
    if n <= 4:
        return [word_list]
    # Split long phrases evenly into balanced 3-4 word chunks (no 2-word orphan fragments)
    num_chunks = 2 if n <= 8 else 3
    sizes = [n // num_chunks + (1 if i < n % num_chunks else 0) for i in range(num_chunks)]
    out, idx = [], 0
    for sz in sizes:
        out.append(word_list[idx:idx + sz])
        idx += sz
    return out

EMPHASIS = {"stranger", "memory", "fruit", "nothing", "summer", "station", "universe", "trains", "name", "what", "ifs", "never", "case"}
chunks = []
w_cursor = 0
for p in phrase_timings:
    raw_tokens = [tok for tok in p["text"].strip().split() if tok]
    p_words = words[w_cursor:w_cursor + len(raw_tokens)]
    w_cursor += len(raw_tokens)
    for idx, tok in enumerate(raw_tokens):
        p_words[idx] = {**p_words[idx], "display": tok}
    sub_chunks = chunk_words(p_words)
    for si, ch in enumerate(sub_chunks):
        c_start = ch[0]["startFrame"]
        c_end = ch[-1]["endFrame"]
        # Hold last chunk in a phrase 4 frames gently into the silence (except right at silence drop before twist)
        is_drop_edge = (p["index"] == 16 and si == len(sub_chunks) - 1)
        next_phrase_start = phrase_timings[p["index"]]["startFrame"] if p["index"] < len(phrase_timings) else total_frames
        if si == len(sub_chunks) - 1 and not is_drop_edge:
            c_end = min(next_phrase_start - 2, c_end + 5)
        chunks.append({
            "a": c_start,
            "b": max(c_start + 3, c_end),
            "words": [
                {
                    "text": w["display"],
                    "a": w["startFrame"],
                    "b": w["endFrame"],
                    "accent": w["word"].strip(".,?!…*").lower() in EMPHASIS,
                }
                for w in ch
            ],
        })

CAPTIONS_TS = os.path.join(ROOT, "src", "videos", "station", "captionsData.ts")
with open(CAPTIONS_TS, "w", encoding="utf-8") as f:
    f.write("// Auto-generated from station-short/voice.mp3 by station-short/align_voice.py\n")
    f.write("export type CaptionWord = { text: string; a: number; b: number; accent: boolean };\n")
    f.write("export type CaptionChunk = { a: number; b: number; words: CaptionWord[] };\n")
    f.write("export const CAPTION_CHUNKS: CaptionChunk[] = ")
    f.write(json.dumps(chunks, indent=2, ensure_ascii=False))
    f.write(";\n")

print(f"Duration: {duration:.6f}s -> {total_frames} frames @ {FPS}fps | {len(chunks)} caption chunks")
print(f"Silence drop before twist: {s_starts[15]:.3f}s..{s_ends[15]:.3f}s (f{int(round(s_starts[15]*FPS))}..f{int(round(s_ends[15]*FPS))})")
for p in phrase_timings:
    print(f"  {p['index']:2d}. [{p['start']:5.2f}s..{p['end']:5.2f}s | f{p['startFrame']:4d}..{p['endFrame']:4d}] ({p['beat']:10s}) {p['text']}")
