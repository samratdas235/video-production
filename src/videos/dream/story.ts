// Timeline for Unfinished Dream (21.38s = 641 frames @ 30 fps, 720x1280 vertical 9:16).
// Strictly synced to dream-short/voice/words.json!
// - Frame 0 poster-ready minimalist mirror lake + wooden pier + lone glowing lantern
// - 4 emotional lighting beats: mist -> twilight -> midnight -> home
// - 0.74s quiet breath silence drop (f392..f415) right before "we happened." (f415)

import { DreamMood } from "./moods";

export const FPS = 30;
export const TOTAL = 641;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smoother = (x: number) => {
  const u = clamp01(x);
  return u * u * u * (u * (u * 6 - 15) + 10);
};
export const easeOut3 = (x: number) => 1 - (1 - clamp01(x)) ** 3;

export type ShotDef = {
  id: number;
  a: number;
  b: number;
  light: DreamMood;
  sunAz: number;
  sunEl: number;
};

export const SHOTS: ShotDef[] = [
  { id: 1, a: 0,   b: 128, light: "mist",     sunAz: 4,  sunEl: 8 },
  { id: 2, a: 128, b: 272, light: "twilight", sunAz: 6,  sunEl: 5 },
  { id: 3, a: 272, b: 458, light: "midnight", sunAz: 0,  sunEl: 21 },
  { id: 4, a: 458, b: 641, light: "home",     sunAz: 4,  sunEl: 8 },
];

export const XFADE: Record<number, number> = { 2: 22, 3: 24, 4: 26 };

export const CUE_HAPPENED_F = 415; // "we happened." right after 0.74s silence drop!
export const CUE_HOME_F = 522;     // "the universe felt like home."

export type CamState = { pos: V3; look: V3; fov: number; roll: number };

// World layout:
// - Mirror water plane at y = 0.0
// - Wooden pier runs straight out from z = +7.5 to z = 0.0, top deck y = 0.56, width = 1.65
// - Quiet figure sits at the very end of the pier at (-0.10, 0.56, 0.12) facing -z
// - Warm glowing paper pier lantern rests beside them at (0.56, 0.56, 0.30)
// - Three floating paper lanterns drift gently outward at z = -4..-16
// - Twin luminous hero stars hang high & clean above the distant mirror horizon
export function camAt(id: number, f: number): CamState {
  if (id === 1) {
    // Shot 1 (Mist Dusk): Slow serene forward glide down the pier framing vast sky & mirror water
    const u = easeOut3(f / 128);
    return {
      pos: [0.08 - 0.14 * u, 1.56 - 0.08 * u, 5.85 - 0.95 * u],
      look: [0.02, 1.55 + 0.12 * u, -4.0],
      fov: 45 - 1.2 * u,
      roll: -0.3 + 0.3 * u,
    };
  }
  if (id === 2) {
    // Shot 2 (Twilight): Intimate poetic side-3/4 glide closer to pier lantern & figure watching lanterns drift
    const lf = Math.max(0, f - 128);
    const u = smoother(lf / 144);
    return {
      pos: [-1.45 + 0.42 * u, 1.38 + 0.06 * u, 3.65 - 0.45 * u],
      look: [0.16, 1.26 + 0.10 * u, -1.8],
      fov: 41 - 1.0 * u,
      roll: 0.4 - 0.25 * u,
    };
  }
  if (id === 3) {
    // Shot 3 (Midnight Stars): Centered, reverent upward tilt revealing the twin companion stars brightening on "we happened."
    const lf = Math.max(0, f - 272);
    const u = easeOut3(lf / 186);
    const hapBoost = f >= CUE_HAPPENED_F ? easeOut3((f - CUE_HAPPENED_F) / 42) : 0;
    return {
      pos: [0.02 + 0.04 * u, 1.26 + 0.08 * u, 4.35 - 0.35 * u + 0.35 * hapBoost],
      look: [0.0, 1.85 + 0.65 * u + 0.25 * hapBoost, -6.0],
      fov: 44 + 2.0 * hapBoost,
      roll: 0,
    };
  }
  // Shot 4 (Home Dawn): Slow luminous pull-back as warm dawn softens the horizon beneath the stars
  const lf = Math.max(0, f - 458);
  const u = easeOut3(lf / 183);
  return {
    pos: [-0.08 + 0.08 * u, 1.38 + 0.42 * u, 4.75 + 2.85 * u],
    look: [0.0, 1.68 + 0.48 * u, -4.5],
    fov: 45 + 3.0 * u,
    roll: -0.2 + 0.2 * u,
  };
}

export function shotAt(f: number): ShotDef {
  for (let i = SHOTS.length - 1; i >= 0; i--) {
    if (f >= SHOTS[i].a) return SHOTS[i];
  }
  return SHOTS[0];
}

export function layersAt(f: number): { id: number; alpha: number }[] {
  const s = shotAt(f);
  const x = XFADE[s.id];
  if (x && s.id > 1 && f < s.a + x) {
    const a = smoother((f - s.a) / x);
    return [
      { id: s.id - 1, alpha: 1 },
      { id: s.id, alpha: a },
    ];
  }
  return [{ id: s.id, alpha: 1 }];
}
