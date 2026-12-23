import asyncio
import json
import subprocess
from pathlib import Path
import edge_tts

OUT = Path(r"e:\Antigravity\insta-reel-ai\sample-short\voice")
OUT.mkdir(parents=True, exist_ok=True)

# Pause markers are created cleanly by synthesizing beat-by-beat or full narration with punctuation,
# then adding an explicit 0.42s breath/drop before the twist ("It wasn't even the first time.").
PARTS = [
    ("hook", "In September 2013, a brand-new London skyscraper quietly melted a luxury car parked across the street.", 0.35),
    ("setting", "Twenty Fenchurch Street—nicknamed the Walkie-Talkie—rose thirty-seven storeys above London with a sweeping wall of curved glass.", 0.25),
    ("esc1", "At noon, sunlight hit that curve. First, shop doormats started smoking.", 0.20),
    ("esc2", "Then a reporter fried an egg right on the pavement.", 0.20),
    ("snap", "And a parked Jaguar's wing mirror literally sagged like warm wax.", 0.28),
    ("deadpan1", "Luckily, the developers paid the nine-hundred-forty-six-pound repair bill.", 0.22),
    ("deadpan2", "Unluckily, they couldn't turn off the sun.", 0.30),
    ("explain1", "A flat window bounces light straight back. But a concave curve bends every ray inward toward one tiny spot—just like a kid holding a magnifying glass over the sidewalk, heating the street to seventy-two degrees Celsius.", 0.28),
    ("fix", "So engineers bolted giant aluminum shades across the glass to break the beam.", 0.48),  # 0.48s silence drop before twist!
    ("twist", "It wasn't even the first time. Four years earlier, the exact same architect built a curved hotel in Las Vegas—that singed swimmers' hair by the pool.", 0.45),
]

VOICE = "en-US-AndrewNeural"
RATE = "+4%"

async def synth_part(idx: int, tag: str, text: str):
    mp3_path = OUT / f"part_{idx:02d}_{tag}.mp3"
    wav_path = OUT / f"part_{idx:02d}_{tag}.wav"
    comm = edge_tts.Communicate(text, VOICE, rate=RATE, boundary="WordBoundary")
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
        ["ffmpeg", "-y", "-v", "error", "-i", str(mp3_path), "-ac", "1", "-ar", "48000", "-c:a", "pcm_s16le", str(wav_path)],
        check=True,
    )
    # Probe actual wav duration
    dur = float(subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", str(wav_path)],
        text=True,
    ).strip())
    return wav_path, dur, words

async def main():
    all_words = []
    concat_inputs = []
    t_cursor = 0.15  # 0.15s clean lead-in
    sil_lead = OUT / "sil_lead.wav"
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=mono", "-t", f"{t_cursor:.3f}", "-c:a", "pcm_s16le", str(sil_lead)],
        check=True,
    )
    concat_inputs.append(sil_lead)

    beat_times = {}
    for idx, (tag, text, pad_after) in enumerate(PARTS):
        wav_path, dur, words = await synth_part(idx, tag, text)
        beat_times[tag] = {"start": round(t_cursor, 3), "end": round(t_cursor + dur, 3), "pad_end": round(t_cursor + dur + pad_after, 3)}
        for w in words:
            all_words.append({
                "w": w["w"],
                "s": round(t_cursor + w["s"], 3),
                "e": round(t_cursor + w["e"], 3),
                "beat": tag,
            })
        concat_inputs.append(wav_path)
        t_cursor += dur

        sil_path = OUT / f"sil_{idx:02d}_{tag}.wav"
        subprocess.run(
            ["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=mono", "-t", f"{pad_after:.3f}", "-c:a", "pcm_s16le", str(sil_path)],
            check=True,
        )
        concat_inputs.append(sil_path)
        t_cursor += pad_after

    # Concatenate into voice.wav
    list_txt = OUT / "concat.txt"
    list_txt.write_text("\n".join(f"file '{p.name}'" for p in concat_inputs), encoding="utf-8")
    voice_wav = OUT / "voice.wav"
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", str(list_txt), "-c:a", "pcm_s16le", str(voice_wav)],
        check=True,
    )
    (OUT / "words.json").write_text(json.dumps({"duration": round(t_cursor, 3), "beats": beat_times, "words": all_words}, indent=2), encoding="utf-8")
    print(f"Total voice duration: {t_cursor:.3f}s ({round(t_cursor * 30)} frames @ 30fps), {len(all_words)} words")
    for k, v in beat_times.items():
        print(f"  {k:10s}: {v['start']:6.2f}s -> {v['end']:6.2f}s (pad -> {v['pad_end']:6.2f}s)")

asyncio.run(main())
