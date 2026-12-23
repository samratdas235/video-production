// Dynamic per-beat lighting, sky-dome gradient & display-referred color grade presets for PeaceShort.
// Emotional progression (never monotone): golden -> dusk -> starlight (indigo-to-soft-dawn horizon).
import { LightPreset, WorldLook } from "../bridge/lights";
import { GradeParams } from "../bridge/grade";
import { LightMood } from "./story";

export const PEACE_LIGHTS: Record<LightMood, LightPreset> = {
  golden: {
    az: 12, el: 10,
    lit: [1.56, 1.12, 0.72], shade: [0.24, 0.22, 0.36], lift: [0.06, 0.05, 0.12], lambert: 0.32, sideK: 0.80, term: 0.14,
    charTint: [1.0, 0.88, 0.74], charShade: 0.84, charGrad: 0.10, bodyGrad: 0.22, sideTint: [0.88, 0.80, 0.94],
    blob: [0.56, 0.50, 0.58], actorShadow: true,
    top: "#4e568f", hor: "#ffbe7d", skyCurve: [0.04, 0.55, 0.9], fog: "#efa97e", fogNear: 24, fogFar: 240,
    sunDisc: "#ffe2b0", sunCol: "#ffba75", sunI: 3.4, sky: "#d8b4b8", ground: "#6f5d52", hemiI: 0.62,
    bias: -0.0004, normalBias: 0.02,
  },
  dusk: {
    az: 8, el: 5,
    lit: [1.34, 0.88, 1.04], shade: [0.19, 0.18, 0.34], lift: [0.05, 0.04, 0.10], lambert: 0.28, sideK: 0.78, term: 0.20,
    charTint: [0.98, 0.82, 0.88], charShade: 0.80, charGrad: 0.10, bodyGrad: 0.22, sideTint: [0.82, 0.76, 0.96],
    blob: [0.42, 0.38, 0.54], actorShadow: false,
    top: "#1e2759", hor: "#e5887c", skyCurve: [0.04, 0.5, 0.78], fog: "#815c7e", fogNear: 20, fogFar: 210,
    sunDisc: "#ffa882", sunCol: "#ff9678", sunI: 1.8, sky: "#765d94", ground: "#3f324d", hemiI: 0.56,
    bias: -0.0003, normalBias: 0.02,
  },
  starlight: {
    az: 24, el: 22,
    lit: [0.84, 0.96, 1.28], shade: [0.13, 0.16, 0.29], lift: [0.04, 0.05, 0.11], lambert: 0.22, sideK: 0.78, term: 0.26,
    charTint: [0.88, 0.92, 1.04], charShade: 0.82, charGrad: 0.08, bodyGrad: 0.18, sideTint: [0.78, 0.84, 1.0],
    blob: [0.34, 0.38, 0.52], actorShadow: false,
    top: "#0a1026", hor: "#384e7d", skyCurve: [0.02, 0.44, 0.76], fog: "#1b2847", fogNear: 20, fogFar: 210,
    sunDisc: "#eef4ff", sunCol: "#a8c4f7", sunI: 1.15, sky: "#334775", ground: "#182034", hemiI: 0.50,
    bias: -0.0003, normalBias: 0.02,
  },
};

export const PEACE_LOOK: Record<LightMood, WorldLook> = {
  golden: {
    sky: { c: ["#ffd296", "#f8a978", "#d9888c", "#7c6ea3", "#3e538c"], e: [0, 4, 11, 22, 42] },
    water: { near: "#3e466e", mid: "#31375c", far: "#252947", crest: "#f2c6ae", trough: "#1a1e38", glint: "#ffe8d4", shade: [0.46, 0.44, 0.64] },
    cloud: { lit: "#ffe2be", mid: "#f5aa92", shade: "#a883ab" },
    bounce: [0.04, 0.02, 0.0], sat: 1.08,
  },
  dusk: {
    sky: { c: ["#ef9a86", "#cb7189", "#77518a", "#3d3670", "#1a204a"], e: [0, 4, 11, 22, 42] },
    water: { near: "#3e466e", mid: "#31375c", far: "#252947", crest: "#d99290", trough: "#1a1e38", glint: "#ffc59e", shade: [0.46, 0.44, 0.64] },
    cloud: { lit: "#ffc4ad", mid: "#b882a0", shade: "#5e4a78" },
    bounce: [0.02, 0.01, 0.03], sat: 1.06,
  },
  starlight: {
    // Velvet midnight indigo melting down into a faint gentle dawn-blue & whisper-peach horizon
    sky: { c: ["#7d85ab", "#3b4c7a", "#1f2e59", "#121b3d", "#070c1f"], e: [0, 5, 13, 25, 46] },
    water: { near: "#1d2c4f", mid: "#172340", far: "#111b33", crest: "#7c99cf", trough: "#0c1224", glint: "#e0ebff", shade: [0.35, 0.40, 0.60] },
    cloud: { lit: "#748ab8", mid: "#455680", shade: "#212c4a" },
    bounce: [0.0, 0.01, 0.03], sat: 0.96,
  },
};

export const PEACE_GRADES: Record<LightMood, GradeParams> = {
  golden: {
    ky: [0.01, 0.10, 0.27, 0.60, 0.84, 0.95, 1],
    sat: [1.04, 1.10, 1.06],
    tintS: [0.016, -0.004], tintM: [0.006, 0.004], tintH: [-0.012, 0.008],
    vig: [0.16, 0.44],
  },
  dusk: {
    ky: [0.012, 0.09, 0.25, 0.58, 0.82, 0.94, 1],
    sat: [1.06, 1.08, 1.02],
    tintS: [0.020, -0.006], tintM: [0.008, -0.004], tintH: [-0.010, 0.004],
    vig: [0.20, 0.42],
  },
  starlight: {
    ky: [0.015, 0.09, 0.24, 0.54, 0.80, 0.93, 1],
    sat: [0.96, 1.02, 1.08],
    tintS: [0.024, -0.004], tintM: [0.012, -0.002], tintH: [0.004, 0.004],
    vig: [0.24, 0.36],
  },
};
