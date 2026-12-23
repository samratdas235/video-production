// Timeline for PeaceShort (15.0s = 450 frames @ 30fps, 1080x1920 vertical 9:16).
// Follows References/STYLE_BLUEPRINT.md:
// - Frame 0 poster-ready (golden hilltop mound, boy seated watching sunset sky)
// - Dynamic lighting across 3 emotional beats: golden -> dusk -> starlight
// - Silence drop before "Peace was never far away"
// - Continuous 30fps eased camera motion & atmospheric creep (zero dead freezes)

export const FPS = 30;
export const TOTAL = 450;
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

export type LightMood = "golden" | "dusk" | "starlight";

export type ShotDef = {
  id: number;
  a: number;
  b: number;
  light: LightMood;
  sunAz: number;
  sunEl: number;
};

// Beat boundaries locked exactly to peace-short/voice/words.json:
// - heart:   0.45s ->  4.03s (f 14..121) -> Shot 1 (golden)
// - sky:     4.53s ->  8.11s (f136..243) -> Shot 2 (dusk) [silence drop f245..263]
// - peace:   8.79s -> 10.50s (f264..315) -> Shot 3 (starlight blooms on rebound!)
// - breathe:10.86s -> 12.97s (f326..389) + lingering stars fade to f450
export let SHOTS: ShotDef[] = [
  { id: 1, a: 0,   b: 130, light: "golden",    sunAz: 10, sunEl: 9 },
  { id: 2, a: 130, b: 263, light: "dusk",      sunAz: 12, sunEl: 5 },
  { id: 3, a: 263, b: 450, light: "starlight", sunAz: 9,  sunEl: 19 },
];

export const XFADE: Record<number, number> = { 2: 18, 3: 20 };

// Exact vocal silence drop frames (from peace-short/voice/words.json)
export const SILENCE_DROP_A = 245;
export const SILENCE_DROP_B = 263;

export type CamState = { pos: V3; look: V3; fov: number; roll: number };

// Mound world coordinates:
// - Mound crest at (0, 2.20, 0), sloping smoothly down to valley floor y = 0
// - Boy sits at (-0.15, 2.18, 0.25) facing -z (looking out over the vast sky & distant mountains)
// - Weathered wooden bench sits slightly right of him at (1.02, 2.08, -0.05)
// - Warm glowing brass lantern rests near the bench leg at (0.56, 2.12, 0.22)
// - Lone curved hillside tree silhouette at (-4.2, 1.45, -4.6) framing upper-left sky
export function camAt(id: number, f: number): CamState {
  if (id === 1) {
    // Shot 1 (Golden Hour): Frame 0 postcard view — boy + bench + lantern + lone tree + sunset sun all framed cleanly!
    const u = easeOut3(f / 130);
    return {
      pos: [
        -1.05 + 0.30 * u + 0.0012 * f,
        2.84 + 0.06 * u,
        5.15 - 0.65 * u,
      ],
      look: [0.16, 3.22 + 0.14 * u, -2.5],
      fov: 46 - 1.5 * u,
      roll: -0.6 + 0.3 * u,
    };
  }
  if (id === 2) {
    // Shot 2 (Twilight Dusk): Tender centered 3/4 view framing the boy's full serene profile & waving scarf + twilight glow
    const lf = Math.max(0, f - 130);
    const u = smoother(lf / 133);
    return {
      pos: [
        -1.95 + 0.32 * u,
        2.90 + 0.04 * u,
        2.65 - 0.25 * u,
      ],
      look: [-0.08, 3.04 + 0.08 * u, 0.22],
      fov: 40 - 1.0 * u,
      roll: 0.5 - 0.25 * u,
    };
  }
  // Shot 3 (Starlight -> Whisper of Dawn): Slow poetic pull-back revealing crescent moon, starfield & rising fireflies above him
  const lf = Math.max(0, f - 263);
  const u = easeOut3(lf / 187);
  const creep = lf * 0.0018;
  return {
    pos: [
      0.32 - 0.18 * u,
      2.68 + 0.28 * u + creep * 0.06,
      4.15 + 2.45 * u + creep,
    ],
    look: [0.10, 3.45 + 0.72 * u, -3.0],
    fov: 45 + 3.5 * u,
    roll: -0.4 + 0.4 * u,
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

export function dofAt(f: number): { cInf: number; focus?: (f: number) => V3 } {
  const s = shotAt(f);
  if (s.id === 1) {
    return { cInf: 8, focus: () => [-0.15, 2.85, 0.25] };
  }
  if (s.id === 2) {
    return { cInf: 13, focus: () => [-0.10, 2.92, 0.20] };
  }
  // Vast starlit sky pull-back: crisp boy + softly glowing stars/fireflies
  const u = clamp01((f - s.a) / 140);
  return { cInf: 6 - 3 * u, focus: () => [-0.15, 2.90, 0.25] };
}
