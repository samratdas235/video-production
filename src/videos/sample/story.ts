// Timeline for "The Skyscraper That Melted a Luxury Car" (20 Fenchurch Street, London 2013 + Vdara Las Vegas callback).
// All timings locked to sample-short/voice/words.json (59.728 s = 1792 frames @ 30 fps).
// Follows References/STYLE_BLUEPRINT.md:
// - Frame 0 is poster-ready (no black intro)
// - Per-beat dynamic lighting shifts ("day" -> "noon" -> "overcast" -> "golden")
// - Fast-attack / skewed ease-out and smootherstep camera moves, continuous subtle creep on holds
// - 4f white flashes on Hook end (f217) and Twist drop slam (f1525) after 14f (0.48s) silence drop

export const FPS = 30;
export const TOTAL = 1792;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const smoother = (x: number) => { const u = clamp01(x); return u * u * u * (u * (u * 6 - 15) + 10); };
// Skewed fast-attack / long ease-out measured in Sample 8 (peak velocity ~26% through move)
export const easeOut3 = (x: number) => 1 - (1 - clamp01(x)) ** 3;

export type LightMood = "day" | "noon" | "overcast" | "golden";
export type SceneMode = "london" | "diagram" | "vegas";

export type ShotDef = {
  id: number;
  a: number;
  b: number;
  light: LightMood;
  scene: SceneMode;
  sunAz?: number;
  sunEl?: number;
};

// Beat boundaries from sample-short/voice/words.json:
// hook:     0.15s ->  7.29s  (f0..219)
// setting:  7.29s -> 14.69s  (f219..441)
// esc1:    14.69s -> 19.65s  (f441..590)
// esc2:    19.65s -> 22.63s  (f590..679)
// snap:    22.63s -> 26.75s  (f679..803)
// deadpan1:26.75s -> 31.07s  (f803..932)
// deadpan2:31.07s -> 33.82s  (f932..1015)
// explain1:33.82s -> 46.32s  (f1015..1390) -> diagram (f1015..1195) + magnifying kid (f1195..1390)
// fix:     46.32s -> 50.85s  (f1390..1525) -> silence drop f1511..1525 (14f = 0.48s)
// twist:   50.85s -> 59.73s  (f1525..1792) -> Vegas pool twist!
export const SHOTS: ShotDef[] = [
  { id: 1,  a: 0,    b: 219,  light: "noon",     scene: "london",  sunAz: 42,  sunEl: 58 }, // Hook: parked Jaguar + towering Walkie-Talkie
  { id: 2,  a: 219,  b: 441,  light: "day",      scene: "london",  sunAz: 110, sunEl: 46 }, // Setting: 37-storey tower over London street + bus
  { id: 3,  a: 441,  b: 590,  light: "noon",     scene: "london",  sunAz: 25,  sunEl: 62 }, // Esc1: Noon sun hits curve -> smoking doormat
  { id: 4,  a: 590,  b: 679,  light: "noon",     scene: "london",  sunAz: 35,  sunEl: 58 }, // Esc2: Reporter fries egg on sidewalk
  { id: 5,  a: 679,  b: 803,  light: "noon",     scene: "london",  sunAz: 30,  sunEl: 60 }, // Snap: Jaguar mirror warps/sags like wax (f743)
  { id: 6,  a: 803,  b: 932,  light: "overcast", scene: "london",  sunAz: 135, sunEl: 55 }, // Deadpan1: Shocked owner + £946 bill prop
  { id: 7,  a: 932,  b: 1015, light: "noon",     scene: "london",  sunAz: 10,  sunEl: 52 }, // Deadpan2: Tilt up to blazing sun above facade
  { id: 8,  a: 1015, b: 1195, light: "day",      scene: "diagram", sunAz: 65,  sunEl: 42 }, // Explain1a: Flat vs concave light-ray bench
  { id: 9,  a: 1195, b: 1390, light: "noon",     scene: "london",  sunAz: 45,  sunEl: 54 }, // Explain1b: Kid holding magnifying glass -> 72°C
  { id: 10, a: 1390, b: 1525, light: "day",      scene: "london",  sunAz: 100, sunEl: 44 }, // Fix: Aluminum louvers snap across facade + silence drop
  { id: 11, a: 1525, b: 1792, light: "golden",   scene: "vegas",   sunAz: 14,  sunEl: 12 }, // Twist: Las Vegas Vdara crescent tower + singed hair!
];

// White flash transitions (4 frames each, decaying exponential envelope)
export const FLASHES = [217, 1525];
// Crossfades (half-width in frames around shot start)
export const XFADE: Record<number, number> = { 8: 6, 9: 6 };

// Key frame triggers (aligned 0-3 frames before words.json cues)
export const HOOK_MELT_F = 128;      // "melted" @ 4.34s (f130)
export const SMOKE_START_F = 535;    // "doormats started smoking" @ 17.86s
export const EGG_SIZZLE_F = 615;     // "fried an egg" @ 20.54s
export const MIRROR_SAG_F = 740;     // "sagged like warm wax" @ 24.76s (f743)
export const BILL_POP_F = 850;       // "nine-hundred-forty-six-pound" @ 28.42s
export const CURVE_BEND_F = 1090;    // "concave curve bends" @ 36.44s (f1093)
export const TEMP_POP_F = 1318;      // "seventy-two degrees" @ 44.03s (f1321)
export const LOUVER_SNAP_F = 1412;   // "bolted giant aluminum shades" @ 47.12s
export const SILENCE_DROP_F = 1511;  // 50.37s -> 50.85s (0.48s)
export const VEGAS_SINGE_F = 1720;   // "singed swimmers' hair" @ 57.39s (f1722)

// Impact kicks (7-frame alternating shake)
const KICKS: [number, number][] = [
  [HOOK_MELT_F, 0.08],
  [MIRROR_SAG_F, 0.14],
  [LOUVER_SNAP_F, 0.07],
  [1526, 0.16],
  [VEGAS_SINGE_F, 0.12],
];

export type CamState = { pos: V3; look: V3; fov: number; roll: number };
type CamKey = { f: number; dur?: number; cut?: boolean; s: (f: number) => CamState };

// World layout coordinates:
// - Walkie-Talkie skyscraper stands at z = -26, x = 0 (south concave glass faces +z toward street!)
// - Fenchurch Street sidewalk & curb at z = 6..12, road z = 12..20
// - Parked Jaguar at [x = -2.2, y = 0, z = 8.2], angled slight yaw
// - Storefront & smoking doormat at [x = 4.6, y = 0, z = 6.2]
// - Reporter + frying pan at [x = 1.6, y = 0, z = 9.0]
// - Kid with magnifying glass at [x = 9.5, y = 0, z = 9.5]
// - Vegas Vdara pool at [x = 0, y = 0, z = 10], crescent tower at [0, 0, -28]
const CAMS: Record<number, CamKey[]> = {
  1: [
    // Frame 0 poster: clean low-angle framing full Jaguar + owner + Walkie-Talkie tower behind
    { f: 0, s: (f) => ({ pos: [-5.8 + 0.004 * f, 1.95, 16.0 - 0.014 * f], look: [-0.8, 4.4 + 0.008 * f, -4.0], fov: 44, roll: -1.5 }) },
    { f: 118, dur: 28, s: (f) => ({ pos: [-4.8 + 0.002 * (f - 118), 1.48, 12.9 - 0.007 * (f - 118)], look: [-2.15, 0.98, 8.8], fov: 36, roll: 1.8 }) },
  ],
  2: [
    // Wide London geography: reveals flared 37-storey Walkie-Talkie + red double-decker bus scale reference
    { f: 219, s: (f) => ({ pos: [10.5 - 0.01 * (f - 219), 4.2 + 0.018 * (f - 219), 27.5 - 0.016 * (f - 219)], look: [0.5, 12.0 + 0.024 * (f - 219), -14.0], fov: 46, roll: -1.8 }) },
  ],
  3: [
    // Sun hits glass -> smooth drop onto alarmed shopkeeper + smoking storefront doormat
    { f: 441, s: (f) => ({ pos: [5.0, 4.0 - 0.02 * (f - 441), 16.5 - 0.02 * (f - 441)], look: [2.2, 8.2 - 0.065 * (f - 441), -8.0], fov: 42, roll: 1.2 }) },
    { f: 515, dur: 24, s: (f) => ({ pos: [3.9 - 0.003 * (f - 515), 1.55, 12.2 - 0.01 * (f - 515)], look: [3.95, 1.05, 6.3], fov: 38, roll: -1.2 }) },
  ],
  4: [
    // Close-up: reporter crouching by sizzling egg pan on pavement
    { f: 590, s: (f) => ({ pos: [2.2 - 0.004 * (f - 590), 1.22, 12.1 - 0.012 * (f - 590)], look: [1.15, 0.65, 8.85], fov: 36, roll: 1.8 }) },
  ],
  5: [
    // Snap: tight close-up on Jaguar wing mirror sagging like warm wax (world mirror ~[-2.65, 0.98, 9.15])
    { f: 679, s: (f) => ({ pos: [-4.85 + 0.002 * (f - 679), 1.48, 12.9 - 0.01 * (f - 679)], look: [-2.15, 0.98, 8.8], fov: 35, roll: -2.4 }) },
  ],
  6: [
    // Deadpan1: overcast slate, shocked car owner + developer + £946 repair bill
    { f: 803, s: (f) => ({ pos: [-0.85, 1.55, 15.0 - 0.012 * (f - 803)], look: [-0.80, 1.42, 9.65], fov: 38, roll: 0.0 }) },
  ],
  7: [
    // Deadpan2: tilt up straight into the blazing sun over the concave tower
    { f: 932, s: (f) => {
      const u = easeOut3((f - 932) / 60);
      return { pos: [0.0, 2.2 + 3.0 * u, 19.0 - 0.015 * (f - 932)], look: [0.0, 7.0 + 18.0 * u, -24.0], fov: 44, roll: 0.0 };
    }},
  ],
  8: [
    // Diagram: clean 3/4 view of flat-vs-concave mirror & glowing sunbeams
    { f: 1015, s: (f) => ({ pos: [2.8 - 0.008 * (f - 1015), 3.4, 9.6 - 0.008 * (f - 1015)], look: [0.0, 1.4, 0.0], fov: 38, roll: 0.0 }) },
  ],
  9: [
    // Kid holding diegetic magnifying glass over sidewalk hotspot -> push in for 72°C badge
    { f: 1195, s: (f) => ({ pos: [9.7 - 0.003 * (f - 1195), 1.52, 15.0 - 0.012 * (f - 1195)], look: [9.55, 1.02, 9.4], fov: 38, roll: 2.0 }) },
  ],
  10: [
    // Fix: looking up at Walkie-Talkie as aluminum louvers snap across glass
    { f: 1390, s: (f) => ({ pos: [-4.5 + 0.01 * (f - 1390), 3.5, 20.0 - 0.018 * (f - 1390)], look: [0.0, 13.5, -24.0], fov: 44, roll: -2.0 }) },
  ],
  11: [
    // Twist: Las Vegas Vdara crescent tower behind pool & palms -> push to singed swimmer + melting cup
    { f: 1525, s: (f) => ({ pos: [4.2 - 0.012 * (f - 1525), 4.2 - 0.008 * (f - 1525), 23.5 - 0.028 * (f - 1525)], look: [0.4, 6.2 - 0.018 * (f - 1525), -5.0], fov: 46, roll: 2.0 }) },
    { f: 1625, dur: 34, s: (f) => ({ pos: [0.95 - 0.004 * (f - 1625), 1.55, 14.4 - 0.01 * (f - 1625)], look: [-0.45, 1.25, 9.65], fov: 38, roll: -1.6 }) },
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

// Per-shot Depth of Field (cInf px at 1080x1920): 12-15 on close-ups/inserts, 0-4 on wides/diagrams
export function dofAt(f: number): { cInf: number; focus?: (f: number) => V3 } {
  const s = shotAt(f);
  switch (s.id) {
    case 1: return f < 115 ? { cInf: 4, focus: () => [-2.0, 1.2, 8.2] } : { cInf: 12, focus: () => [-2.25, 0.98, 8.95] };
    case 2: return { cInf: 0 };
    case 3: return f < 515 ? { cInf: 4 } : { cInf: 11, focus: () => [3.95, 1.05, 6.3] };
    case 4: return { cInf: 13, focus: () => [1.15, 0.65, 8.85] };
    case 5: return { cInf: 14, focus: () => [-2.45, 0.98, 9.05] };
    case 6: return { cInf: 10, focus: () => [-0.80, 1.25, 9.65] };
    case 7: return { cInf: 0 };
    case 8: return { cInf: 6, focus: () => [0, 1.4, 0] };
    case 9: return { cInf: 11, focus: () => [9.65, 0.96, 9.4] };
    case 10: return { cInf: 0 };
    case 11: return f < 1620 ? { cInf: 0 } : { cInf: 11, focus: () => [-0.45, 1.25, 9.65] };
    default: return { cInf: 0 };
  }
}
