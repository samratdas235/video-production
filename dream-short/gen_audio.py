"""Generate deep, chill, emotionally expressive poetic voiceover (edge-tts, per-line phrasing)
+ lush felt-piano/string-pad/lakeside-breeze score in Abmaj9 for Unfinished Dream,
mastered to -14.0 LUFS, and emit captionsData.ts + words.json.
"""
import asyncio
import json
import re
import subprocess
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, fftconvolve
import edge_tts

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "dream-short" / "voice"
PUB = ROOT / "public" / "dream"
OUT.mkdir(parents=True, exist_ok=True)
PUB.mkdir(parents=True, exist_ok=True)

SR = 48000
FPS = 30
VOICE = "en-US-AndrewNeural"

# Per-line emotional expression: (tag, tts_text, display_text, rate, pitch, pause_after_s)
PARTS = [
    ("found",     "I think I found you",              "I think I found you",              "-14%", "-3Hz", 0.36),
    ("never",     "in a place I had never been.",     "in a place I had never been.",     "-18%", "-5Hz", 0.72),
    ("perhaps",   "Perhaps, we were always there.",   "Perhaps, we were always there...", "-16%", "-4Hz", 0.48),
    ("dream",     "in some unfinished dream.",        "in some unfinished dream.",        "-20%", "-6Hz", 0.86),
    ("tomorrow",  "And if tomorrow forgets us,",      "And if tomorrow forgets us,",      "-16%", "-4Hz", 0.42),
    ("stars",     "I hope the stars remember,",       "I hope the stars remember—",       "-18%", "-4Hz", 0.82),  # silence drop!
    ("happened",  "we happened.",                     "we happened.",                     "-24%", "-7Hz", 0.86),  # tender bloom!
    ("while",     "And for a little while,",          "And for a little while...",        "-18%", "-5Hz", 0.50),
    ("home",      "the universe felt like home.",     "the universe felt like home.",     "-22%", "-5Hz", 2.15),  # lingering peaceful outro!
]

EMPHASIS = {"found", "never", "unfinished", "dream", "stars", "remember", "happened", "universe", "home"}

async def synth_part(idx: int, tag: str, text: str, rate: str, pitch: str):
    mp3_path = OUT / f"part_{idx:02d}_{tag}.mp3"
    wav_path = OUT / f"part_{idx:02d}_{tag}.wav"
    last_err = None
    for attempt in range(4):
        try:
            comm = edge_tts.Communicate(text, VOICE, rate=rate, pitch=pitch, boundary="WordBoundary")
            words = []
            with open(mp3_path, "wb") as f:
                async for chunk in comm.stream():
                    if chunk["type"] == "audio":
                        f.write(chunk["data"])
                    elif chunk["type"] == "WordBoundary":
                        s = chunk["offset"] / 10_000_000.0
                        d = chunk["duration"] / 10_000_000.0
                        words.append({"w": chunk["text"], "s": s, "e": s + d})
            break
        except Exception as e:
            last_err = e
            await asyncio.sleep(1.2 * (attempt + 1))
    else:
        raise last_err

    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-i", str(mp3_path), "-ac", "1", "-ar", str(SR), "-c:a", "pcm_s16le", str(wav_path)],
        check=True,
    )
    sr_r, data = wavfile.read(str(wav_path))
    assert sr_r == SR
    audio = data.astype(np.float32) / 32768.0
    env = np.abs(audio)
    nz = np.where(env > 0.007)[0]
    if len(nz) > 0:
        a = max(0, nz[0] - int(0.05 * SR))
        b = min(len(audio), nz[-1] + int(0.11 * SR))
        audio = audio[a:b]
        shift = a / SR
    else:
        shift = 0.0
    for w in words:
        w["s"] = max(0.0, w["s"] - shift)
        w["e"] = max(w["s"] + 0.05, w["e"] - shift)

    # Gentle anti-click fades
    fi = min(int(0.020 * SR), len(audio) // 4)
    fo = min(int(0.045 * SR), len(audio) // 4)
    if fi > 1:
        audio[:fi] *= np.linspace(0, 1, fi)
    if fo > 1:
        audio[-fo:] *= np.linspace(1, 0, fo)
    return audio, words

def make_ir(dur=3.2, decay=2.1, sr=SR, seed=42):
    rng = np.random.default_rng(seed)
    n = int(dur * sr)
    t = np.arange(n) / sr
    ir = rng.standard_normal(n).astype(np.float32) * np.exp(-decay * t)
    sos = butter(2, 2600, btype="low", fs=sr, output="sos")
    ir = sosfilt(sos, ir).astype(np.float32)
    fade_in = int(0.025 * sr)
    ir[:fade_in] *= np.linspace(0, 1, fade_in)
    ir /= np.max(np.abs(ir)) + 1e-8
    return ir

def midi_to_hz(m):
    return 440.0 * (2.0 ** ((m - 69) / 12.0))

def felt_piano_note(freq, dur, vel=0.45, sr=SR):
    n = int(dur * sr)
    t = np.arange(n) / sr
    sig = (
        1.00 * np.sin(2 * np.pi * freq * t) * np.exp(-0.92 * t)
        + 0.30 * np.sin(2 * np.pi * freq * 2.0015 * t) * np.exp(-1.75 * t)
        + 0.07 * np.sin(2 * np.pi * freq * 3.004 * t) * np.exp(-2.8 * t)
        + 0.04 * np.sin(2 * np.pi * freq * 0.5 * t) * np.exp(-0.75 * t)
    )
    attack = np.minimum(1.0, t / 0.028) ** 1.5
    release = np.clip((dur - t) / 0.35, 0.0, 1.0)
    sig *= attack * release * vel
    sos = butter(2, min(1650, freq * 5.2), btype="low", fs=sr, output="sos")
    return sosfilt(sos, sig).astype(np.float32)

def glass_bell(freq, dur=2.6, vel=0.14, sr=SR):
    n = int(dur * sr)
    t = np.arange(n) / sr
    sig = (
        np.sin(2 * np.pi * freq * t) * np.exp(-1.6 * t)
        + 0.25 * np.sin(2 * np.pi * freq * 2.756 * t) * np.exp(-3.6 * t)
    )
    att = np.minimum(1.0, t / 0.014)
    rel = np.clip((dur - t) / 0.35, 0.0, 1.0)
    return (sig * att * rel * vel).astype(np.float32)

def synth_score(dur_s, beat_times, drop_a, drop_b):
    n = int(round(dur_s * SR))
    t = np.arange(n) / SR
    left = np.zeros(n, dtype=np.float32)
    right = np.zeros(n, dtype=np.float32)

    def add_note(st, midi, nd, vel, pan=0.0, bell=False):
        i0 = int(st * SR)
        if i0 >= n:
            return
        sig = glass_bell(midi_to_hz(midi), nd, vel) if bell else felt_piano_note(midi_to_hz(midi), nd, vel)
        i1 = min(n, i0 + len(sig))
        seg = sig[: i1 - i0]
        gL = np.cos((pan + 1) * np.pi / 4)
        gR = np.sin((pan + 1) * np.pi / 4)
        left[i0:i1] += seg * gL
        right[i0:i1] += seg * gR

    # Key: Abmaj9 -> Fm9 -> Dbmaj9 -> Ebsus4 -> Abmaj9 (deeply chill, dreamy, bittersweet, warm)
    t_perhaps = beat_times["perhaps"]["start"]
    t_tom = beat_times["tomorrow"]["start"]
    t_hap = beat_times["happened"]["start"]
    t_while = beat_times["while"]["start"]
    t_home = beat_times["home"]["start"]

    # Bar 1: Abmaj9 (intro -> never)
    for st, m, nd, v, p in [
        (0.18, 44, 4.6, 0.27, -0.14), (0.85, 51, 4.2, 0.19, 0.18),
        (1.60, 55, 3.8, 0.20, -0.10), (2.40, 58, 3.6, 0.18, 0.24),
        (3.25, 60, 3.4, 0.17, -0.22), (4.10, 63, 3.2, 0.15, 0.16),
    ]:
        add_note(st, m, nd, v, p)

    # Bar 2: Fm9 (perhaps -> dream)
    for dt, m, nd, v, p in [
        (0.0, 41, 4.8, 0.26, -0.16), (0.75, 48, 4.2, 0.19, 0.20),
        (1.55, 55, 3.8, 0.20, -0.08), (2.35, 56, 3.8, 0.18, 0.22),
        (3.20, 60, 3.6, 0.17, -0.20), (4.05, 67, 3.4, 0.14, 0.14),
    ]:
        add_note(t_perhaps + dt, m, nd, v, p)

    # Bar 3: Ebsus4 / Cm7 (tomorrow -> stars, fading into silence drop)
    for dt, m, nd, v, p in [
        (0.0, 39, 4.2, 0.25, -0.14), (0.70, 51, 3.6, 0.18, 0.18),
        (1.45, 56, 3.4, 0.19, -0.10), (2.25, 58, 3.0, 0.17, 0.20),
        (3.00, 63, 2.8, 0.15, -0.18),
    ]:
        add_note(t_tom + dt, m, nd, v, p)

    # Re-entry bloom right on "we happened." (Dbmaj9 + tiny luminous starlight glass bell!)
    add_note(t_hap - 0.04, 37, 5.2, 0.29, -0.10)
    add_note(t_hap + 0.02, 49, 4.8, 0.22, 0.14)
    add_note(t_hap + 0.06, 56, 4.8, 0.20, -0.18)
    add_note(t_hap + 0.12, 60, 4.6, 0.18, 0.20)
    add_note(t_hap + 0.08, 72, 3.2, 0.11, 0.08, bell=True)   # star shimmer on "happened"
    add_note(t_hap + 0.90, 63, 3.6, 0.17, -0.12)

    # Bar 5: Tender resolution Abmaj9 ("And for a little while... the universe felt like home.")
    add_note(t_while + 0.05, 44, 5.4, 0.26, -0.14)
    add_note(t_while + 0.65, 51, 4.8, 0.19, 0.18)
    add_note(t_while + 1.30, 55, 4.5, 0.19, -0.10)
    add_note(t_home - 0.05, 60, 4.8, 0.21, 0.16)
    add_note(t_home + 0.55, 63, 4.6, 0.19, -0.14)
    add_note(t_home + 1.25, 67, 4.5, 0.17, 0.20)
    add_note(t_home + 0.10, 75, 3.6, 0.085, -0.05, bell=True)  # whisper chime on "home"
    add_note(t_home + 2.05, 68, 4.0, 0.14, 0.04)

    # Warm cello/string pad breathing beneath every chord
    pad = np.zeros((n, 2), dtype=np.float32)
    chords = [
        (0.0, t_perhaps + 0.4, [44, 51, 55, 60], 0.050),
        (t_perhaps, t_tom + 0.3, [41, 48, 56, 60], 0.048),
        (t_tom, drop_a + 0.06, [39, 51, 56, 58], 0.044),
        (drop_b, t_while + 0.4, [37, 49, 56, 60, 63], 0.058),
        (t_while, dur_s, [44, 51, 55, 60, 67], 0.056),
    ]
    for c0, c1, midis, amp in chords:
        i0 = max(0, int(c0 * SR))
        i1 = min(n, int(c1 * SR))
        if i1 <= i0:
            continue
        lt = np.arange(i1 - i0) / SR
        env = np.minimum(1.0, lt / 0.95) * np.minimum(1.0, (lt[-1] - lt) / 0.65 + 1e-4)
        for j, m in enumerate(midis):
            f = midi_to_hz(m)
            pad[i0:i1, 0] += np.sin(2 * np.pi * (f * 0.9984) * lt + j * 0.7) * env * amp
            pad[i0:i1, 1] += np.sin(2 * np.pi * (f * 1.0016) * lt + j * 1.4) * env * amp
    sos_p = butter(2, 820, btype="low", fs=SR, output="sos")
    left += sosfilt(sos_p, pad[:, 0]).astype(np.float32)
    right += sosfilt(sos_p, pad[:, 1]).astype(np.float32)

    # Lush warm hall reverb
    irL = make_ir(3.2, 1.9, seed=17)
    irR = make_ir(3.2, 2.0, seed=31)
    wetL = fftconvolve(left, irL, mode="full")[:n]
    wetR = fftconvolve(right, irR, mode="full")[:n]
    wetL /= (np.max(np.abs(wetL)) / (np.max(np.abs(left)) + 1e-6)) + 1e-6
    wetR /= (np.max(np.abs(wetR)) / (np.max(np.abs(right)) + 1e-6)) + 1e-6
    musL = 0.54 * left + 0.54 * wetL
    musR = 0.54 * right + 0.54 * wetR

    # Intentional silence drop before "we happened."
    duck = np.ones(n, dtype=np.float32)
    da, db = int((drop_a - 0.16) * SR), int(drop_a * SR)
    dc, dd = int((drop_b - 0.04) * SR), int((drop_b + 0.18) * SR)
    if 0 < da < db < dc < dd < n:
        duck[da:db] = np.linspace(1.0, 0.07, db - da)
        duck[db:dc] = 0.07
        duck[dc:dd] = np.linspace(0.07, 1.0, dd - dc)
    musL *= duck
    musR *= duck

    # Soft lakeside night breeze + faint gentle water shimmer
    rng = np.random.default_rng(108)
    wL = rng.standard_normal(n).astype(np.float32)
    wR = rng.standard_normal(n).astype(np.float32)
    sos_b = butter(3, [140, 520], btype="band", fs=SR, output="sos")
    wL = sosfilt(sos_b, wL)
    wR = sosfilt(sos_b, wR)
    swell = 0.62 + 0.38 * np.sin(2 * np.pi * 0.09 * t + 0.4)
    w_gain = 0.036 * swell * (0.45 + 0.55 * duck)
    musL += wL * w_gain
    musR += wR * w_gain

    # Tender smooth fade-out at end
    fo = int(1.9 * SR)
    if fo < n:
        fade = np.linspace(1.0, 0.0, fo) ** 1.6
        musL[-fo:] *= fade
        musR[-fo:] *= fade
    return musL, musR

def make_caption_chunks(all_words, beat_display, total_frames):
    by_beat = {}
    order = []
    for w in all_words:
        b = w["beat"]
        if b not in by_beat:
            by_beat[b] = []
            order.append(b)
        by_beat[b].append(w)

    chunks = []
    for bi, b in enumerate(order):
        ws = by_beat[b]
        disp_tokens = beat_display[b].split()
        mapped = []
        for idx, w in enumerate(ws):
            dtext = disp_tokens[idx] if idx < len(disp_tokens) else w["w"]
            clean = re.sub(r"[^a-zA-Z]", "", dtext).lower()
            mapped.append({
                "text": dtext,
                "a": int(round(w["s"] * FPS)),
                "b": int(round(w["e"] * FPS)),
                "accent": clean in EMPHASIS,
            })
        ca = max(0, mapped[0]["a"] - 4)
        if bi + 1 < len(order):
            next_a = int(round(by_beat[order[bi + 1]][0]["s"] * FPS))
            cb = min(next_a - 4, mapped[-1]["b"] + 16)
        else:
            cb = min(total_frames - 8, mapped[-1]["b"] + 46)
        chunks.append({"a": ca, "b": max(ca + 10, cb), "words": mapped})
    return chunks

async def main():
    all_words = []
    beat_times = {}
    beat_display = {}
    voice_segs = []
    t_cursor = 0.55  # calm breath before first line

    for idx, (tag, tts_text, disp_text, rate, pitch, pad_after) in enumerate(PARTS):
        audio, words = await synth_part(idx, tag, tts_text, rate, pitch)
        dur = len(audio) / SR
        beat_display[tag] = disp_text
        beat_times[tag] = {
            "start": round(t_cursor, 3),
            "end": round(t_cursor + dur, 3),
            "pad_end": round(t_cursor + dur + pad_after, 3),
        }
        for w in words:
            all_words.append({
                "w": w["w"],
                "s": round(t_cursor + w["s"], 3),
                "e": round(t_cursor + w["e"], 3),
                "beat": tag,
            })
        voice_segs.append((t_cursor, audio))
        t_cursor += dur + pad_after

    total_dur = round(t_cursor, 3)
    actual_n = int(round(total_dur * SR))

    voice_track = np.zeros(actual_n, dtype=np.float32)
    for st, seg in voice_segs:
        i0 = int(st * SR)
        i1 = min(actual_n, i0 + len(seg))
        voice_track[i0:i1] += seg[: i1 - i0]

    # Intimate warm poetry vocal EQ + soft wooden plate reverb tail
    sos_hp = butter(2, 85, btype="high", fs=SR, output="sos")
    sos_lp = butter(1, 7200, btype="low", fs=SR, output="sos")
    v_eq = sosfilt(sos_lp, sosfilt(sos_hp, voice_track)).astype(np.float32)

    v_ir = make_ir(1.9, 3.4, seed=77)
    v_wet = fftconvolve(v_eq, v_ir, mode="full")[:actual_n]
    v_wet /= (np.max(np.abs(v_wet)) / (np.max(np.abs(v_eq)) + 1e-6)) + 1e-6
    vL = v_eq * 0.94 + v_wet * 0.21
    vR = v_eq * 0.94 + v_wet * 0.19

    drop_a = beat_times["stars"]["end"] + 0.06
    drop_b = beat_times["happened"]["start"] - 0.02
    musL, musR = synth_score(total_dur, beat_times, drop_a, drop_b)

    # Smooth music ducking under spoken words so every fragile syllable breathes clearly
    v_env = np.abs(v_eq)
    win = int(0.20 * SR)
    smooth_env = np.convolve(v_env, np.ones(win, dtype=np.float32) / win, mode="same")
    mus_duck = np.clip(1.0 - 2.4 * smooth_env, 0.44, 1.0)
    musL *= mus_duck
    musR *= mus_duck

    stereo = np.stack([vL * 0.95 + musL * 0.62, vR * 0.95 + musR * 0.62], axis=1)
    peak = np.max(np.abs(stereo)) + 1e-8
    stereo = stereo / max(peak, 1.0) * 0.92

    raw_wav = OUT / "mix_raw.wav"
    wavfile.write(str(raw_wav), SR, np.clip(stereo * 32767.0, -32767, 32767).astype(np.int16))

    final_wav = PUB / "mix.wav"
    subprocess.run(
        [
            "ffmpeg", "-y", "-v", "error", "-i", str(raw_wav),
            "-af", "loudnorm=I=-14:TP=-1.0:LRA=6.0",
            "-ar", str(SR), "-ac", "2", "-c:a", "pcm_s16le", str(final_wav),
        ],
        check=True,
    )

    total_frames = int(round(total_dur * FPS))
    meta = {
        "voice": VOICE,
        "fps": FPS,
        "duration": total_dur,
        "totalFrames": total_frames,
        "silenceDrop": {
            "start": round(drop_a, 3),
            "end": round(drop_b, 3),
            "startFrame": int(round(drop_a * FPS)),
            "endFrame": int(round(drop_b * FPS)),
        },
        "beats": beat_times,
        "words": all_words,
    }
    (OUT / "words.json").write_text(json.dumps(meta, indent=2, ensure_ascii=False), encoding="utf-8")

    chunks = make_caption_chunks(all_words, beat_display, total_frames)
    cap_ts = ROOT / "src" / "videos" / "dream" / "captionsData.ts"
    cap_ts.parent.mkdir(parents=True, exist_ok=True)
    cap_ts.write_text(
        "// Auto-generated by dream-short/gen_audio.py\n"
        "export type CaptionWord = { text: string; a: number; b: number; accent: boolean };\n"
        "export type CaptionChunk = { a: number; b: number; words: CaptionWord[] };\n"
        f"export const CAPTION_CHUNKS: CaptionChunk[] = {json.dumps(chunks, indent=2, ensure_ascii=False)};\n",
        encoding="utf-8",
    )

    print(f"DONE -> {final_wav} | {total_dur:.3f}s ({total_frames} f @ {FPS}fps)")
    print(f"Silence drop: {drop_a:.2f}s -> {drop_b:.2f}s (f{meta['silenceDrop']['startFrame']}..f{meta['silenceDrop']['endFrame']})")
    for k, v in beat_times.items():
        print(f"  {k:9s}: {v['start']:5.2f}s -> {v['end']:5.2f}s (f{round(v['start']*FPS):3d}..f{round(v['end']*FPS):3d})")

asyncio.run(main())
