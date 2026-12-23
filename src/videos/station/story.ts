// Timeline for "Between Two Stations" (42.11s = 1264 frames @ 30 fps).
// Strictly aligned to station-short/voice/words.json without altering voice.mp3.
// Follows References/STYLE_BLUEPRINT.md:
// - Frame 0 poster-ready (no black intro)
// - Dynamic lighting per beat: golden -> day -> noon -> day -> golden -> overcast -> dusk -> night -> dawn
// - Skewed fast-attack easeOut3 & smoother glides + continuous creep on holds (0 frozen spans >= 12f)
// - 4f white flashes on Hook end (f181) and Twist drop reveal (f994) after 21f (0.72s) silence drop (f973..994)

export const FPS = 30;
export const TOTAL = 1264;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => {
  const u = clamp01(x);
  return u * u * (3 - 2 * u);
};
export const smoother = (x: number) => {
  const u = clamp01(x);
  return u * u * u * (u * (u * 6 - 15) + 10);
};
export const easeOut3 = (x: number) => 1 - (1 - clamp01(x)) ** 3;

export type LightMood = "golden" | "day" | "noon" | "overcast" | "dusk" | "night" | "dawn";
export type SceneMode = "station" | "cabin";

export type ShotDef = {
  id: number;
  a: number;
  b: number;
  light: LightMood;
  scene: SceneMode;
  sunAz?: number;
  sunEl?: number;
};

// Beat boundaries from station-short/voice/words.json:
// 1. hook:       0.02s ->  5.75s  (f0..183)
// 2. fruit:      6.44s -> 11.77s  (f183..364)
// 3. summer:    12.46s -> 15.28s  (f364..468)
// 4. motivation:15.89s -> 18.41s  (f468..561)
// 5. perhaps:   19.02s -> 22.17s  (f561..676)
// 6. passing:   22.91s -> 27.91s  (f676..846)
// 7. whatifs:   28.50s -> 32.43s  (f846..994)  [Silence Drop f973..994 = 0.72s]
// 8. twist:     33.15s -> 34.40s  (f994..1041) ["I never found her again."]
// 9. window:    34.98s -> 38.79s  (f1041..1170)
// 10. outro:    39.29s -> 42.11s  (f1170..1264)
export const SHOTS: ShotDef[] = [
  { id: 1,  a: 0,    b: 183,  light: "golden",   scene: "station", sunAz: 24,  sunEl: 14 },
  { id: 2,  a: 183,  b: 364,  light: "day",      scene: "station", sunAz: 52,  sunEl: 46 },
  { id: 3,  a: 364,  b: 468,  light: "noon",     scene: "station", sunAz: 30,  sunEl: 58 },
  { id: 4,  a: 468,  b: 561,  light: "day",      scene: "station", sunAz: 72,  sunEl: 48 },
  { id: 5,  a: 561,  b: 676,  light: "golden",   scene: "station", sunAz: 18,  sunEl: 11 },
  { id: 6,  a: 676,  b: 846,  light: "overcast", scene: "station", sunAz: 120, sunEl: 50 },
  { id: 7,  a: 846,  b: 994,  light: "dusk",     scene: "station", sunAz: 12,  sunEl: 6 },
  { id: 8,  a: 994,  b: 1041, light: "night",    scene: "station", sunAz: 135, sunEl: 34 },
  { id: 9,  a: 1041, b: 1170, light: "night",    scene: "cabin",   sunAz: 45,  sunEl: 26 },
  { id: 10, a: 1170, b: 1264, light: "dawn",     scene: "cabin",   sunAz: 16,  sunEl: 9 },
];

export const FLASHES = [181, 994];
export const XFADE: Record<number, number> = { 5: 5, 10: 8 };

// Exact vocal cue frames (from align_voice.py)
export const CUE_STRANGER_F = 78;     // "I met a stranger" @ f80
export const CUE_MEMORY_F = 115;      // "who felt strangely like a memory" @ f117
export const CUE_BOUGHT_F = 258;      // "I bought nothing…" @ f260
export const CUE_DEST_F = 513;        // "Not for the destination." @ f515
export const CUE_TRAIN_F = 685;       // "passing trains" @ f687
export const CUE_NAME_F = 853;        // "learn their name" @ f855
export const SILENCE_DROP_A = 973;    // 32.43s silence drop starts
export const SILENCE_DROP_B = 994;    // 33.15s twist hits!
export const CUE_JUST_IN_CASE_F = 1232;

const KICKS: [number, number][] = [
  [365, 0.06],  // train arrival brake jolt
  [708, 0.09],  // express locomotive whoosh past platform
  [994, 0.14],  // twist drop punch
];

export type CamState = { pos: V3; look: V3; fov: number; roll: number };
type CamKey = { f: number; dur?: number; cut?: boolean; s: (f: number) => CamState };

// Station world coordinates:
// - Raised platform edge at z = -0.35 (top surface y = 0.38), platform spans z = -6.5..-0.35, x = -22..+22
// - Track 1 runs along z = 1.85; Track 2 along z = 6.2
// - Heritage station building at z = -7.2 (x = -4..+6), canopy overhang to z = -1.6
// - Stranger + wooden fruit crate stand around [x = 1.35, y = 0.38, z = -1.25]
// - Hero 3D woven fruit basket on crate at [x = 0.35, y = 1.05, z = -1.1]
// - Wooden bench at [x = -3.4, y = 0.38, z = -2.2]
// - Station clock/ticket stand at [x = 5.2, y = 0.38, z = -1.8]
// - Cabin interior sits centered around [0, 0, 0], window opens toward -z (exterior sliding platform at z = -4.2)
const CAMS: Record<number, CamKey[]> = {
  1: [
    // Frame 0 poster: low-angle platform framing Traveler (left foreground) + vintage train + Stranger w/ basket + canopy behind
    { f: 0, s: (f) => ({ pos: [-2.6 + 0.008 * f, 1.35, 3.6 - 0.012 * f], look: [0.35, 1.48 + 0.002 * f, -1.6], fov: 42, roll: -1.4 }) },
    // Glide across at "I met a stranger" to frame Stranger & golden hair warm against station lights
    { f: 76, dur: 46, s: (f) => ({ pos: [-0.95 + 0.005 * (f - 76), 1.45, 2.35 - 0.011 * (f - 76)], look: [1.05, 1.38, -1.35], fov: 37, roll: 1.2 }) },
  ],
  2: [
    // Crisp close-up hero angle on overflowing woven fruit basket first, then rack/glide to Traveler & Stranger smiling across
    { f: 183, s: (f) => ({ pos: [-0.45 + 0.003 * (f - 183), 1.48, 0.58 - 0.005 * (f - 183)], look: [0.35, 1.18, -1.10], fov: 38, roll: 1.4 }) },
    { f: 256, dur: 38, s: (f) => ({ pos: [0.55 + 0.002 * (f - 256), 1.48, 1.85 - 0.008 * (f - 256)], look: [0.45, 1.38, -1.35], fov: 39, roll: -1.0 }) },
  ],
  3: [
    // Elevated midsummer 3/4 establishing shot: heritage station, summer flowering gulmohar trees, train gliding in
    { f: 364, s: (f) => ({ pos: [8.4 - 0.022 * (f - 364), 3.6 - 0.008 * (f - 364), 9.6 - 0.016 * (f - 364)], look: [-0.8, 1.8, -2.5], fov: 44, roll: -1.6 }) },
  ],
  4: [
    // Tracking glide past full Return Ticket & Clock Stand as Traveler walks on platform without luggage
    { f: 468, s: (f) => ({ pos: [5.25 - 0.008 * (f - 468), 1.42, 1.45 - 0.008 * (f - 468)], look: [4.95, 1.35, -1.65], fov: 40, roll: 1.2 }) },
    { f: 512, dur: 22, s: (f) => ({ pos: [2.2 - 0.010 * (f - 512), 1.52, 2.45 - 0.008 * (f - 512)], look: [-0.2, 1.32, -1.6], fov: 39, roll: -1.2 }) },
  ],
  5: [
    // Amber golden afternoon: Traveler cleanly in left-center third gazing toward empty striped fruit stall on right
    { f: 561, s: (f) => ({ pos: [-3.9 + 0.006 * (f - 561), 1.56, 3.05 - 0.008 * (f - 561)], look: [-0.65, 1.32, -1.45], fov: 44, roll: 0.8 }) },
  ],
  6: [
    // Overcast moody diagonal platform shot: Traveler in clear foreground as Express Train thunders past on Track 1
    { f: 676, s: (f) => ({ pos: [-3.35 + 0.004 * (f - 676), 1.58, -1.95 + 0.002 * (f - 676)], look: [0.45, 1.42, 0.45], fov: 44, roll: -1.4 }) },
  ],
  7: [
    // Deep dusk push-in under warm cast-iron lamp toward Traveler holding full blank keepsake name-tag
    { f: 846, s: (f) => ({ pos: [-1.45 + 0.003 * (f - 846), 1.50, 1.55 - 0.009 * (f - 846)], look: [-2.68, 1.34, -1.85], fov: 40, roll: 1.0 }) },
  ],
  8: [
    // Twist reveal: cool cobalt night wide pull-back revealing Traveler alone + lone forgotten orange on stall crate
    { f: 994, s: (f) => ({ pos: [1.65 + 0.012 * (f - 994), 1.85 + 0.008 * (f - 994), 3.75 + 0.018 * (f - 994)], look: [-0.75, 1.25, -1.40], fov: 44, roll: 0.0 }) },
  ],
  9: [
    // Inside warm wooden train cabin framing full window sill + Traveler + unfamiliar station gliding outside
    { f: 1041, s: (f) => ({ pos: [0.65 - 0.002 * (f - 1041), 1.36, 2.55 - 0.003 * (f - 1041)], look: [-0.08, 1.32, -1.8], fov: 44, roll: -0.8 }) },
  ],
  10: [
    // Gentle closer push into Traveler's bittersweet hopeful look beside open window into golden-blue dawn
    { f: 1170, s: (f) => ({ pos: [0.55 - 0.0015 * (f - 1170), 1.36, 2.30 - 0.0025 * (f - 1170)], look: [-0.05, 1.32, -1.8], fov: 42, roll: 0.5 }) },
  ],
};

function evalShotCam(id: number, f: number): CamState {
  const keys = CAMS[id];
  if (!keys || keys.length === 1) return keys[0].s(f);
  let idx = 0;
  for (let i = 1; i < keys.length; i++) if (f >= keys[i].f) idx = i;
  const k = keys[idx];
  const cur = k.s(f);
  if (idx === 0 || k.cut) return cur;
  const dur = k.dur ?? 24;
  const t = (f - k.f) / dur;
  if (t >= 1) return cur;
  const prev = keys[idx - 1].s(f);
  const w = easeOut3(t);
  return {
    pos: [prev.pos[0] + (cur.pos[0] - prev.pos[0]) * w, prev.pos[1] + (cur.pos[1] - prev.pos[1]) * w, prev.pos[2] + (cur.pos[2] - prev.pos[2]) * w],
    look: [prev.look[0] + (cur.look[0] - prev.look[0]) * w, prev.look[1] + (cur.look[1] - prev.look[1]) * w, prev.look[2] + (cur.look[2] - prev.look[2]) * w],
    fov: prev.fov + (cur.fov - prev.fov) * w,
    roll: prev.roll + (cur.roll - prev.roll) * w,
  };
}

export function camAt(id: number, f: number): CamState {
  const c = evalShotCam(id, f);
  let kx = 0, ky = 0;
  for (const [kf, amp] of KICKS) {
    const df = f - kf;
    if (df >= 0 && df < 7) {
      const s = df % 2 === 0 ? 1 : -1;
      const d = (1 - df / 7) ** 2;
      kx += s * amp * d;
      ky += s * amp * 0.7 * d;
    }
  }
  return { ...c, pos: [c.pos[0] + kx, c.pos[1] + ky, c.pos[2]] };
}

export function shotAt(f: number): ShotDef {
  for (const s of SHOTS) if (f >= s.a && f < s.b) return s;
  return SHOTS[SHOTS.length - 1];
}

export function layersAt(f: number): { id: number; alpha: number }[] {
  const base = shotAt(f);
  for (const [sidStr, hw] of Object.entries(XFADE)) {
    const sid = Number(sidStr);
    const sh = SHOTS.find((s) => s.id === sid);
    if (!sh) continue;
    const d = f - sh.a;
    if (d >= -hw && d < hw) {
      const prev = SHOTS.find((s) => s.id === sid - 1);
      if (prev) return [{ id: prev.id, alpha: 1 }, { id: sh.id, alpha: smooth((d + hw) / (2 * hw)) }];
    }
  }
  return [{ id: base.id, alpha: 1 }];
}

// Per-shot Depth of Field (cInf px at 1080x1920): 11-14 px on hero close-ups/inserts, 0-4 on wides
export function dofAt(f: number): { cInf: number; focus?: (f: number) => V3 } {
  const s = shotAt(f);
  switch (s.id) {
    case 1: return f < 76 ? { cInf: 4, focus: () => [-0.8, 1.3, -1.2] } : { cInf: 10, focus: () => [1.15, 1.45, -1.35] };
    case 2: return f < 256 ? { cInf: 13, focus: () => [0.35, 1.15, -1.1] } : { cInf: 11, focus: () => [0.7, 1.35, -1.3] };
    case 3: return { cInf: 0 };
    case 4: return f < 512 ? { cInf: 12, focus: () => [5.0, 1.5, -1.8] } : { cInf: 7, focus: () => [-0.2, 1.3, -1.6] };
    case 5: return { cInf: 8, focus: () => [1.1, 1.35, -1.6] };
    case 6: return { cInf: 4, focus: () => [-1.8, 1.35, -1.3] };
    case 7: return { cInf: 13, focus: () => [-2.95, 1.35, -2.05] };
    case 8: return { cInf: 3, focus: () => [-2.0, 1.25, -1.8] };
    case 9: return { cInf: 9, focus: () => [0.22, 1.25, 0.16] };
    case 10: return { cInf: 10, focus: () => [0.22, 1.25, 0.16] };
    default: return { cInf: 0 };
  }
}
