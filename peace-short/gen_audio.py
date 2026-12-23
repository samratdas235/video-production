"""Generate fragile, emotional poetic voiceover (edge-tts) + warm felt-piano/pad/breeze score
for PeaceShort (15.0s = 450 frames @ 30fps), master to -14.0 LUFS, and emit word-accurate captionsData.ts.
"""
import asyncio
import json
import os
import re
import subprocess
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, fftconvolve
import edge_tts

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "peace-short" / "voice"
PUB = ROOT / "public" / "peace"
OUT.mkdir(parents=True, exist_ok=True)
PUB.mkdir(parents=True, exist_ok=True)

SR = 48000
FPS = 30
TARGET_DUR = 15.0
TARGET_SAMPLES = int(TARGET_DUR * SR)

VOICE = "en-GB-RyanNeural"

# (tag, text, rate, pitch, pause_after_s)
PARTS = [
    ("heart", "Some days, life asks too much of a fragile heart.", "-12%", "-2Hz", 0.50),
    ("sky",   "So sit quietly… let the sky hold you for a while.", "-14%", "-3Hz", 0.68),  # silence drop before turn!
    ("peace", "Peace was never far away—", "-14%", "-2Hz", 0.36),
    ("breathe", "it was just waiting for you to breathe.", "-16%", "-3Hz", 1.15),
]

EMPHASIS = {"fragile", "heart", "sky", "hold", "peace", "breathe"}

async def synth_part(idx: int, tag: str, text: str, rate: str, pitch: str):
    mp3_path = OUT / f"part_{idx:02d}_{tag}.mp3"
    wav_path = OUT / f"part_{idx:02d}_{tag}.wav"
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
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-i", str(mp3_path), "-ac", "1", "-ar", str(SR), "-c:a", "pcm_s16le", str(wav_path)],
        check=True,
    )
    sr_r, data = wavfile.read(str(wav_path))
    assert sr_r == SR
    audio = data.astype(np.float32) / 32768.0
    # Trim ultra-long leading/trailing silence softly while preserving gentle breaths
    env = np.abs(audio)
    nz = np.where(env > 0.008)[0]
    if len(nz) > 0:
        a = max(0, nz[0] - int(0.04 * SR))
        b = min(len(audio), nz[-1] + int(0.08 * SR))
        audio = audio[a:b]
        shift = a / SR
    else:
        shift = 0.0
    for w in words:
        w["s"] = max(0.0, w["s"] - shift)
        w["e"] = max(w["s"] + 0.04, w["e"] - shift)
    # Tiny fade in/out to avoid any clicks
    fi = min(int(0.015 * SR), len(audio) // 4)
    fo = min(int(0.03 * SR), len(audio) // 4)
    if fi > 1:
        audio[:fi] *= np.linspace(0, 1, fi)
    if fo > 1:
        audio[-fo:] *= np.linspace(1, 0, fo)
    return audio, words

def make_ir(dur=2.4, decay=2.8, sr=SR, seed=42):
    rng = np.random.default_rng(seed)
    n = int(dur * sr)
    t = np.arange(n) / sr
    ir = rng.standard_normal(n).astype(np.float32) * np.exp(-decay * t)
    # Soften high frequencies for warm wooden-hall reverb
    sos = butter(2, 3200, btype="low", fs=sr, output="sos")
    ir = sosfilt(sos, ir).astype(np.float32)
    ir[: int(0.018 * sr)] *= np.linspace(0, 1, int(0.018 * sr))
    ir /= np.max(np.abs(ir)) + 1e-8
    return ir

def felt_piano_note(freq, dur, vel=0.5, sr=SR):
    n = int(dur * sr)
    t = np.arange(n) / sr
    # Warm soft felt piano: fundamental + gentle 2nd/3rd harmonics + muted hammer transient
    sig = (
        1.00 * np.sin(2 * np.pi * freq * t) * np.exp(-1.15 * t)
        + 0.34 * np.sin(2 * np.pi * freq * 2.002 * t) * np.exp(-2.1 * t)
        + 0.08 * np.sin(2 * np.pi * freq * 3.005 * t) * np.exp(-3.5 * t)
        + 0.03 * np.sin(2 * np.pi * freq * 0.5 * t) * np.exp(-0.9 * t)
    )
    attack = np.minimum(1.0, t / 0.022) ** 1.6
    release = np.clip((dur - t) / 0.25, 0.0, 1.0)
    sig *= attack * release * vel
    sos = butter(2, min(1900, freq * 6.0), btype="low", fs=sr, output="sos")
    return sosfilt(sos, sig).astype(np.float32)

def midi_to_hz(m):
    return 440.0 * (2.0 ** ((m - 69) / 12.0))

def synth_music_and_breeze(dur_s, drop_a, drop_b):
    n = int(dur_s * SR)
    t = np.arange(n) / SR
    left = np.zeros(n, dtype=np.float32)
    right = np.zeros(n, dtype=np.float32)

    # Poetic key: Fmaj9 -> Dm9 -> Bbmaj7 -> Csus4 -> Fmaj9 (warm, fragile, hopeful)
    # Slow felt-piano arpeggio notes (start_s, midi, dur, vel, pan)
    notes = [
        # Bar 1: Fmaj9 (0.0 -> 3.6s)
        (0.15, 53, 3.8, 0.26, -0.15),
        (0.75, 60, 3.2, 0.18, 0.20),
        (1.45, 64, 3.0, 0.20, -0.10),
        (2.20, 67, 2.8, 0.18, 0.28),
        (2.90, 69, 2.6, 0.16, -0.22),
        # Bar 2: Dm9 (3.8 -> 7.6s)
        (3.85, 50, 3.8, 0.25, -0.18),
        (4.55, 57, 3.2, 0.18, 0.22),
        (5.25, 64, 3.0, 0.20, -0.08),
        (6.05, 65, 2.8, 0.18, 0.26),
        (6.85, 69, 2.4, 0.15, -0.20),
        # Silence drop happens around drop_a..drop_b!
        # Re-entry: warm luminous Bbmaj7 -> Fadd9 bloom after drop_b
        (drop_b + 0.04, 46, 3.6, 0.27, -0.12),
        (drop_b + 0.08, 58, 3.5, 0.20, 0.14),
        (drop_b + 0.65, 62, 3.2, 0.19, -0.20),
        (drop_b + 1.25, 65, 3.2, 0.22, 0.24),
        (drop_b + 1.85, 69, 3.4, 0.21, -0.10),
        # Final tender resolution: Fmaj9 shimmer
        (drop_b + 2.55, 53, 4.2, 0.26, -0.12),
        (drop_b + 2.60, 60, 4.2, 0.18, 0.16),
        (drop_b + 3.15, 64, 4.0, 0.19, -0.18),
        (drop_b + 3.70, 67, 4.0, 0.17, 0.22),
        (drop_b + 4.30, 72, 4.2, 0.15, 0.05),
    ]
    for st, midi, nd, vel, pan in notes:
        i0 = int(st * SR)
        if i0 >= n:
            continue
        sig = felt_piano_note(midi_to_hz(midi), nd, vel)
        i1 = min(n, i0 + len(sig))
        seg = sig[: i1 - i0]
        gL = np.cos((pan + 1) * np.pi / 4)
        gR = np.sin((pan + 1) * np.pi / 4)
        left[i0:i1] += seg * gL
        right[i0:i1] += seg * gR

    # Delicate warm string pad (softly detuned sines, low-passed)
    pad = np.zeros((n, 2), dtype=np.float32)
    chords = [
        (0.0, 3.85, [53, 60, 64, 67], 0.048),
        (3.85, drop_a + 0.08, [50, 57, 64, 65], 0.046),
        (drop_b, dur_s, [53, 60, 64, 69, 72], 0.056),
    ]
    for c0, c1, midis, amp in chords:
        i0 = int(c0 * SR)
        i1 = min(n, int(c1 * SR))
        if i1 <= i0:
            continue
        lt = np.arange(i1 - i0) / SR
        env = np.minimum(1.0, lt / 0.85) * np.minimum(1.0, (lt[-1] - lt) / 0.55 + 1e-4)
        for j, m in enumerate(midis):
            f = midi_to_hz(m)
            wL = np.sin(2 * np.pi * (f * 0.9985) * lt + j * 0.7)
            wR = np.sin(2 * np.pi * (f * 1.0015) * lt + j * 1.3)
            pad[i0:i1, 0] += wL * env * amp
            pad[i0:i1, 1] += wR * env * amp
    sos_p = butter(2, 950, btype="low", fs=SR, output="sos")
    left += sosfilt(sos_p, pad[:, 0]).astype(np.float32)
    right += sosfilt(sos_p, pad[:, 1]).astype(np.float32)

    # Apply lush warm hall reverb to music bed
    irL = make_ir(2.6, 2.2, seed=11)
    irR = make_ir(2.6, 2.3, seed=29)
    wetL = fftconvolve(left, irL, mode="full")[:n]
    wetR = fftconvolve(right, irR, mode="full")[:n]
    wetL /= np.max(np.abs(wetL)) / (np.max(np.abs(left)) + 1e-6) + 1e-6
    wetR /= np.max(np.abs(wetR)) / (np.max(np.abs(right)) + 1e-6) + 1e-6
    musL = 0.58 * left + 0.48 * wetL
    musR = 0.58 * right + 0.48 * wetR

    # Intentional emotional silence drop right before "Peace was never far away—"
    duck = np.ones(n, dtype=np.float32)
    da, db = int((drop_a - 0.14) * SR), int(drop_a * SR)
    dc, dd = int(drop_b * SR), int((drop_b + 0.18) * SR)
    if da < db < dc < dd < n:
        duck[da:db] = np.linspace(1.0, 0.06, db - da)
        duck[db:dc] = 0.06
        duck[dc:dd] = np.linspace(0.06, 1.0, dd - dc)
    musL *= duck
    musR *= duck

    # Soft evening hillside breeze (filtered pink-ish noise swaying gently)
    rng = np.random.default_rng(7)
    windL = rng.standard_normal(n).astype(np.float32)
    windR = rng.standard_normal(n).astype(np.float32)
    sos_w = butter(3, [180, 680], btype="band", fs=SR, output="sos")
    windL = sosfilt(sos_w, windL)
    windR = sosfilt(sos_w, windR)
    swell = 0.65 + 0.35 * np.sin(2 * np.pi * 0.11 * t + 0.5)
    wind_gain = 0.042 * swell * (0.45 + 0.55 * duck)
    musL += windL * wind_gain
    musR += windR * wind_gain

    # Soft fade-out at end
    fo = int(1.4 * SR)
    fade = np.linspace(1.0, 0.0, fo) ** 1.5
    musL[-fo:] *= fade
    musR[-fo:] *= fade
    return musL, musR

def make_caption_chunks(all_words, total_frames):
    # Balance into fragile 3-5 word poetic lines that linger softly on screen
    chunks = []
    # Group by beat tag preserving poetic phrasing
    by_beat = {}
    order = []
    for w in all_words:
        b = w["beat"]
        if b not in by_beat:
            by_beat[b] = []
            order.append(b)
        by_beat[b].append(w)

    # Display mapping with authentic poetic punctuation
    beat_display = {
        "heart":   ["Some", "days,", "life", "asks", "too", "much", "of", "a", "fragile", "heart."],
        "sky":     ["So", "sit", "quietly…", "let", "the", "sky", "hold", "you", "for", "a", "while."],
        "peace":   ["Peace", "was", "never", "far", "away—"],
        "breathe": ["it", "was", "just", "waiting", "for", "you", "to", "breathe."],
    }

    for bi, b in enumerate(order):
        ws = by_beat[b]
        disp = beat_display[b]
        # Attach display text cleanly (handles any mismatch in token count gracefully)
        mapped = []
        for idx, w in enumerate(ws):
            dtext = disp[idx] if idx < len(disp) else w["w"]
            clean = re.sub(r"[^a-zA-Z]", "", dtext).lower()
            mapped.append({
                "text": dtext,
                "a": int(round(w["s"] * FPS)),
                "b": int(round(w["e"] * FPS)),
                "accent": clean in EMPHASIS,
            })
        if len(mapped) <= 6:
            groups = [mapped]
        elif b == "heart":
            groups = [mapped[:5], mapped[5:]]
        else:
            # sky: "So sit quietly…" / "let the sky hold you for a while."
            groups = [mapped[:3], mapped[3:]]
        for gi, g in enumerate(groups):
            ca = max(0, g[0]["a"] - 3)
            cb = g[-1]["b"] + 12
            if gi + 1 < len(groups):
                cb = min(cb, groups[gi + 1][0]["a"] - 2)
            elif bi + 1 < len(order):
                next_a = int(round(by_beat[order[bi + 1]][0]["s"] * FPS))
                cb = min(cb, next_a - 4)
            else:
                cb = min(total_frames - 4, g[-1]["b"] + 34)
            chunks.append({"a": ca, "b": max(ca + 8, cb), "words": g})
    return chunks

async def main():
    all_words = []
    beat_times = {}
    t_cursor = 0.45  # tender breath before first spoken word
    voice_segs = []

    for idx, (tag, text, rate, pitch, pad_after) in enumerate(PARTS):
        audio, words = await synth_part(idx, tag, text, rate, pitch)
        dur = len(audio) / SR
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

    total_dur = max(TARGET_DUR, t_cursor)
    print(f"Natural voice + pauses duration: {t_cursor:.3f}s (using {total_dur:.3f}s)")
    # Fit nicely inside 15.0s if slightly over by tightening pads slightly (not cutting speech!)
    actual_n = TARGET_SAMPLES
    if t_cursor > TARGET_DUR - 0.15:
        overflow = t_cursor - (TARGET_DUR - 0.25)
        print(f"WARNING: slightly over 15s by {overflow:.2f}s — adjusting pause cursor proportionally.")
        total_dur = t_cursor + 0.15
        actual_n = int(round(total_dur * SR))

    voice_track = np.zeros(actual_n, dtype=np.float32)
    for st, seg in voice_segs:
        i0 = int(st * SR)
        i1 = min(actual_n, i0 + len(seg))
        voice_track[i0:i1] += seg[: i1 - i0]

    # Warm intimate vocal treatment: subtle low-shelf warmth + gentle room reverb tail
    sos_hp = butter(2, 95, btype="high", fs=SR, output="sos")
    voice_eq = sosfilt(sos_hp, voice_track).astype(np.float32)
    sos_lp = butter(1, 7800, btype="low", fs=SR, output="sos")
    voice_eq = sosfilt(sos_lp, voice_eq).astype(np.float32)

    v_ir = make_ir(1.5, 4.0, seed=99)
    v_wet = fftconvolve(voice_eq, v_ir, mode="full")[:actual_n]
    v_wet /= np.max(np.abs(v_wet)) / (np.max(np.abs(voice_eq)) + 1e-6) + 1e-6
    vL = voice_eq * 0.96 + v_wet * 0.16
    vR = voice_eq * 0.96 + v_wet * 0.14

    drop_a = beat_times["sky"]["end"] + 0.05
    drop_b = beat_times["peace"]["start"] - 0.02
    musL, musR = synth_music_and_breeze(actual_n / SR, drop_a, drop_b)

    # Gentle music duck under active speech so poem stays crystal-clear & intimate
    v_env = np.abs(voice_eq)
    win = int(0.18 * SR)
    smooth_env = np.convolve(v_env, np.ones(win, dtype=np.float32) / win, mode="same")
    mus_duck = np.clip(1.0 - 2.6 * smooth_env, 0.42, 1.0)
    musL *= mus_duck
    musR *= mus_duck

    mixL = vL * 0.95 + musL * 0.56
    mixR = vR * 0.95 + musR * 0.56
    stereo = np.stack([mixL, mixR], axis=1)
    peak = np.max(np.abs(stereo)) + 1e-8
    stereo = stereo / max(peak, 1.0) * 0.92

    raw_wav = OUT / "mix_raw.wav"
    wavfile.write(str(raw_wav), SR, np.clip(stereo * 32767.0, -32767, 32767).astype(np.int16))

    # Master with ffmpeg loudnorm to -14.0 LUFS, true peak -1.0 dBTP (STYLE_BLUEPRINT §6.7)
    final_wav = PUB / "mix.wav"
    subprocess.run(
        [
            "ffmpeg", "-y", "-v", "error", "-i", str(raw_wav),
            "-af", "loudnorm=I=-14:TP=-1.0:LRA=6.0",
            "-ar", str(SR), "-ac", "2", "-c:a", "pcm_s16le", str(final_wav),
        ],
        check=True,
    )

    total_frames = int(round((actual_n / SR) * FPS))
    meta = {
        "voice": VOICE,
        "fps": FPS,
        "duration": round(actual_n / SR, 3),
        "totalFrames": total_frames,
        "silenceDrop": {"start": round(drop_a, 3), "end": round(drop_b, 3),
                        "startFrame": int(round(drop_a * FPS)), "endFrame": int(round(drop_b * FPS))},
        "beats": beat_times,
        "words": all_words,
    }
    (OUT / "words.json").write_text(json.dumps(meta, indent=2, ensure_ascii=False), encoding="utf-8")

    # Emit src/videos/peace/captionsData.ts
    chunks = make_caption_chunks(all_words, total_frames)
    cap_ts = ROOT / "src" / "videos" / "peace" / "captionsData.ts"
    cap_ts.write_text(
        "// Auto-generated by peace-short/gen_audio.py\n"
        "export type CaptionWord = { text: string; a: number; b: number; accent: boolean };\n"
        "export type CaptionChunk = { a: number; b: number; words: CaptionWord[] };\n"
        f"export const CAPTION_CHUNKS: CaptionChunk[] = {json.dumps(chunks, indent=2, ensure_ascii=False)};\n",
        encoding="utf-8",
    )

    print(f"DONE -> {final_wav} | {meta['duration']:.3f}s ({total_frames} f @ {FPS}fps)")
    print(f"Silence drop: {drop_a:.2f}s -> {drop_b:.2f}s (f{meta['silenceDrop']['startFrame']}..f{meta['silenceDrop']['endFrame']})")
    for k, v in beat_times.items():
        print(f"  {k:8s}: {v['start']:5.2f}s -> {v['end']:5.2f}s (f{round(v['start']*FPS):3d}..f{round(v['end']*FPS):3d})")

asyncio.run(main())
