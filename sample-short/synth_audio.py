# Synthesizes original soundtrack + SFX + voice mix for SampleShort ("The Skyscraper That Melted a Luxury Car")
# Uses audio/dsp.py (48 kHz, BS.1770-4 loudness meter, -14.0 LUFS target, <= -1.0 dBFS peak)
# Includes:
# - Speech-keyed ducking (-3.5 dB under active words)
# - Upbeat 105 BPM score switching mood per beat (London bounce -> tense pulse -> deadpan pizzicato -> Vegas brass/synth)
# - Hard 0.48s silence drop (50.37s -> 50.85s) before the Las Vegas twist slam!
import json
import sys
from pathlib import Path
import numpy as np

ROOT = Path(r"e:\Antigravity\insta-reel-ai")
sys.path.insert(0, str(ROOT / "audio"))
import dsp  # noqa: E402

SR = dsp.SR
VOICE_DIR = ROOT / "sample-short" / "voice"
OUT_DIR = ROOT / "sample-short" / "audio"
OUT_DIR.mkdir(parents=True, exist_ok=True)

meta = json.loads((VOICE_DIR / "words.json").read_text(encoding="utf-8"))
DUR = float(meta["duration"])
N = dsp.ns(DUR)
WORDS = meta["words"]

def mtof(midi: float) -> float:
    return 440.0 * (2.0 ** ((midi - 69.0) / 12.0))

def place(buf: np.ndarray, sig: np.ndarray, t_s: float, pan: float = 0.0, gain: float = 1.0):
    i0 = dsp.ns(t_s)
    if i0 >= N or i0 + len(sig) <= 0:
        return
    s0 = max(0, -i0)
    d0 = max(0, i0)
    ln = min(len(sig) - s0, N - d0)
    if ln <= 0:
        return
    chunk = sig[s0:s0 + ln] * gain
    if buf.ndim == 2:
        l_g = np.cos((pan + 1.0) * np.pi / 4.0)
        r_g = np.sin((pan + 1.0) * np.pi / 4.0)
        buf[0, d0:d0 + ln] += chunk * l_g
        buf[1, d0:d0 + ln] += chunk * r_g
    else:
        buf[d0:d0 + ln] += chunk

def synth_pluck(freq: float, dur: float, bright: float = 1.0) -> np.ndarray:
    t = dsp.tt(dur)
    env = np.exp(-t * 9.0) * (1.0 - np.exp(-t * 350.0))
    y = (np.sin(2 * np.pi * freq * t)
         + 0.45 * bright * np.sin(2 * np.pi * 2 * freq * t) * np.exp(-t * 14)
         + 0.20 * bright * np.sin(2 * np.pi * 3 * freq * t) * np.exp(-t * 22))
    return y * env

def synth_bass(freq: float, dur: float) -> np.ndarray:
    t = dsp.tt(dur)
    env = np.exp(-t * 6.5) * (1.0 - np.exp(-t * 180.0))
    y = 0.75 * np.sin(2 * np.pi * freq * t) + 0.35 * np.sin(2 * np.pi * 2 * freq * t)
    return dsp.lp(y * env, 420.0, order=2)

def synth_kick(dur: float = 0.24) -> np.ndarray:
    t = dsp.tt(dur)
    f = 48.0 + 110.0 * np.exp(-t * 36.0)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-t * 14.0) * 0.9

def synth_hat(r: np.random.Generator, dur: float = 0.06) -> np.ndarray:
    t = dsp.tt(dur)
    n = r.standard_normal(len(t))
    return dsp.hp(n, 6500.0, order=2) * np.exp(-t * 65.0) * 0.22

def synth_pad(freq: float, dur: float) -> np.ndarray:
    t = dsp.tt(dur)
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.7
    y = 0.5 * np.sin(2 * np.pi * freq * t) + 0.3 * np.sin(2 * np.pi * freq * 1.5 * t) + 0.2 * np.sin(2 * np.pi * freq * 2.005 * t)
    return dsp.lp(y * env, 1400.0, order=2) * 0.28

def synth_whoosh(r: np.random.Generator, dur: float = 0.35, f_hi: float = 2400.0) -> np.ndarray:
    t = dsp.tt(dur)
    env = np.sin(np.pi * t / dur) ** 1.6
    n = r.standard_normal(len(t))
    return dsp.bp(n, 220.0, f_hi, order=2) * env * 0.45

def synth_sizzle(r: np.random.Generator, dur: float = 2.6) -> np.ndarray:
    t = dsp.tt(dur)
    env = np.sin(np.pi * t / dur) ** 0.5
    n = r.standard_normal(len(t))
    crack = (r.random(len(t)) > 0.996).astype(float) * r.standard_normal(len(t)) * 3.0
    return (dsp.hp(n, 3800.0, order=2) * 0.28 + dsp.bp(crack, 2500.0, 9000.0) * 0.45) * env

def synth_clank(r: np.random.Generator, freq: float = 440.0) -> np.ndarray:
    t = dsp.tt(0.28)
    hit = np.sin(2 * np.pi * freq * t) * np.exp(-t * 28) + 0.5 * np.sin(2 * np.pi * freq * 2.41 * t) * np.exp(-t * 36)
    noise = dsp.bp(r.standard_normal(len(t)), 900, 4000) * np.exp(-t * 60) * 0.4
    return (hit * 0.5 + noise) * 0.65

def main():
    r = np.random.default_rng(42)

    # 1. Load voice (48 kHz mono -> stereo)
    v_raw, sr = dsp.read_wav(str(VOICE_DIR / "voice.wav"))
    assert sr == SR
    v_mono = v_raw[0] if v_raw.ndim > 1 else v_raw
    voice = np.zeros((2, N))
    ln = min(N, len(v_mono))
    voice[0, :ln] = v_mono[:ln]
    voice[1, :ln] = v_mono[:ln]

    # 2. Music bed (105 BPM -> beat = 0.5714s), muted cleanly during 50.37s..50.85s twist silence drop!
    music = np.zeros((2, N))
    bpm = 105.0
    beat = 60.0 / bpm
    # C minor / Eb major playful story progression
    chords = [
        [60, 63, 67, 72],  # Cm
        [58, 62, 65, 70],  # Bb
        [56, 60, 63, 68],  # Ab
        [55, 59, 62, 67],  # G7
    ]
    b_idx = 0
    t_b = 0.0
    while t_b < DUR - 0.15:
        # Hard dead-stop silence drop at 50.28s -> 50.85s (right before Vegas twist!)
        if 50.25 <= t_b < 50.85:
            t_b += beat * 0.5
            b_idx += 1
            continue

        bar = (b_idx // 4) % 4
        step = b_idx % 4
        ch = chords[bar]
        root = ch[0] - 12

        # Kick on 1 & 3 (stronger in hook and Vegas twist!)
        if step in (0, 2):
            kg = 0.65 if (t_b < 7.2 or t_b >= 50.85) else 0.42
            place(music, synth_kick(), t_b, 0.0, kg)
        # Hat on off-beats
        if step in (1, 3):
            place(music, synth_hat(r), t_b, 0.25 if step == 1 else -0.25, 0.45)

        # Bass & pluck motif (paused in deadpan 26.75..33.8s for comedic dryness!)
        if not (26.75 <= t_b < 33.82):
            if step == 0 or step == 2:
                place(music, synth_bass(mtof(root), beat * 0.85), t_b, 0.0, 0.48)
            note = ch[(b_idx * 3) % len(ch)]
            place(music, synth_pluck(mtof(note), beat * 0.7, 1.1 if t_b >= 50.85 else 0.85), t_b, -0.2 if step % 2 == 0 else 0.2, 0.34)
            # 8th-note sparkle on escalation & twist
            if (14.7 <= t_b < 26.5) or t_b >= 50.85:
                n2 = ch[(b_idx + 1) % len(ch)] + 12
                place(music, synth_pluck(mtof(n2), beat * 0.45, 1.2), t_b + beat * 0.5, 0.25, 0.20)
        elif step == 0:
            # Dry deadpan single pizzicato bass note per bar
            place(music, synth_bass(mtof(root), 0.25), t_b, 0.0, 0.35)

        # Warm pad on bar start (after hook, and big warm brass/pad on Vegas twist)
        if step == 0 and (7.3 <= t_b < 26.7 or 33.8 <= t_b < 50.2 or t_b >= 50.85):
            g_pad = 0.38 if t_b >= 50.85 else 0.20
            place(music, synth_pad(mtof(ch[0]), beat * 3.8), t_b, -0.15, g_pad)
            place(music, synth_pad(mtof(ch[2]), beat * 3.8), t_b, 0.15, g_pad * 0.8)

        t_b += beat * 0.5
        b_idx += 1

    # Hard sample-exact silence gate on music between 50.32s and 50.85s
    s_drop0, s_drop1 = dsp.ns(50.32), dsp.ns(50.85)
    music[:, s_drop0:s_drop1] = 0.0

    # 3. SFX events locked to story.ts frames
    sfx = np.zeros((2, N))
    # Hook melt whoosh + sizzle at f128 (4.27s) + hook flash hit at f217 (7.23s)
    place(sfx, synth_whoosh(r, 0.35, 2200), 4.25, -0.2, 0.45)
    place(sfx, synth_pluck(mtof(72), 0.3, 1.3), 7.23, 0.0, 0.55)
    place(sfx, synth_whoosh(r, 0.28, 3000), 7.20, 0.0, 0.50)

    # Doormat smoke sizzle (17.8s -> 19.6s)
    place(sfx, synth_sizzle(r, 1.8), 17.8, 0.25, 0.35)
    # Egg crack + sizzle (20.4s -> 22.6s)
    place(sfx, synth_clank(r, 980), 20.45, 0.1, 0.30)
    place(sfx, synth_sizzle(r, 2.1), 20.55, 0.1, 0.55)

    # Jaguar mirror sag creak + impact thud (24.67s = f740)
    place(sfx, synth_kick(0.3), 24.67, -0.2, 0.70)
    place(sfx, synth_whoosh(r, 0.42, 1100), 24.65, -0.2, 0.50)

    # £946 bill pop chime (28.33s = f850)
    place(sfx, synth_pluck(mtof(79), 0.35, 1.4), 28.33, 0.0, 0.45)
    place(sfx, synth_pluck(mtof(84), 0.45, 1.4), 28.43, 0.1, 0.45)

    # Concave bend shimmer (36.33s = f1090) & 72°C pop (43.93s = f1318)
    place(sfx, synth_whoosh(r, 0.85, 3200), 36.33, 0.0, 0.40)
    place(sfx, synth_pluck(mtof(88), 0.35, 1.5), 43.93, -0.15, 0.50)

    # Aluminum louvers sequential metallic clanks (f1412..1451 = 47.07s..48.37s)
    for idx in range(14):
        place(sfx, synth_clank(r, 380 + idx * 28), 47.07 + idx * 0.09, (idx % 2) * 0.4 - 0.2, 0.32)

    # Las Vegas TWIST impact slam at 50.85s (f1525) right after 0.48s silence drop!
    place(sfx, synth_kick(0.45), 50.85, 0.0, 1.15)
    place(sfx, synth_whoosh(r, 0.40, 4800), 50.85, 0.0, 0.75)
    place(sfx, synth_pad(mtof(72), 1.6), 50.85, 0.0, 0.50)

    # Vegas singed hair sizzle + cartoon stars chime at 57.33s (f1720)
    place(sfx, synth_sizzle(r, 1.4), 57.30, 0.0, 0.55)
    place(sfx, synth_pluck(mtof(84), 0.3, 1.6), 57.33, 0.2, 0.55)

    # 4. Speech-keyed ducking (-4 dB on music during active speech)
    env = np.zeros(N)
    for w in WORDS:
        i0 = max(0, dsp.ns(w["s"] - 0.06))
        i1 = min(N, dsp.ns(w["e"] + 0.12))
        env[i0:i1] = 1.0
    # Smooth ducking envelope (~60ms)
    win = np.ones(int(0.08 * SR)) / int(0.08 * SR)
    env = np.convolve(env, win, mode="same")
    duck_gain = dsp.dbg(-4.0 * env)
    music *= duck_gain

    # 5. Balance stems & normalize master to -14.0 LUFS, peak <= -1.0 dBFS
    v_lufs = dsp.integrated(voice)
    m_lufs = dsp.integrated(music)
    s_lufs = dsp.integrated(sfx)
    if np.isfinite(m_lufs):
        music *= dsp.dbg((v_lufs - 11.5) - m_lufs)
    if np.isfinite(s_lufs):
        sfx *= dsp.dbg((v_lufs - 13.0) - s_lufs)

    mix = voice + music + sfx
    cur_lufs = dsp.integrated(mix)
    gain = dsp.dbg(-14.0 - cur_lufs)
    mix *= gain
    voice *= gain
    music *= gain
    sfx *= gain

    # Soft peak ceiling at -1.0 dBFS
    pk = float(np.max(np.abs(mix)))
    ceil = dsp.dbg(-1.0)
    if pk > ceil:
        mix = np.tanh(mix / ceil * 0.95) * ceil

    dsp.write_wav(str(OUT_DIR / "mix.wav"), mix, 24)
    dsp.write_wav(str(OUT_DIR / "stem_voice.wav"), voice, 24)
    dsp.write_wav(str(OUT_DIR / "stem_music.wav"), music, 24)
    dsp.write_wav(str(OUT_DIR / "stem_sfx.wav"), sfx, 24)
    print(f"Mix written -> {OUT_DIR / 'mix.wav'} | LUFS={dsp.integrated(mix):.2f} | Peak={20*np.log10(np.max(np.abs(mix))+1e-9):.2f} dBFS | LRA={dsp.lra(mix):.2f}")

if __name__ == "__main__":
    main()
