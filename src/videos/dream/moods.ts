// Minimalist, dreamy, evolving per-beat lighting, sky gradients, water sheen & color grades for Unfinished Dream.
// Emotional progression (never monotone): mist -> twilight -> midnight -> home.
import { LightPreset, WorldLook } from "../bridge/lights";
import { GradeParams } from "../bridge/grade";

export type DreamMood = "mist" | "twilight" | "midnight" | "home";

export const DREAM_LIGHTS: Record<DreamMood, LightPreset> = {
  mist: {
    az: 8, el: 8,
    lit: [1.32, 1.12, 1.16], shade: [0.24, 0.24, 0.38], lift: [0.06, 0.06, 0.12], lambert: 0.28, sideK: 0.80, term: 0.20,
    charTint: [0.96, 0.90, 0.94], charShade: 0.84, charGrad: 0.08, bodyGrad: 0.20, sideTint: [0.86, 0.84, 0.98],
    blob: [0.46, 0.44, 0.56], actorShadow: false,
    top: "#3b4275", hor: "#e7b5b8", skyCurve: [0.04, 0.52, 0.85], fog: "#c99eab", fogNear: 18, fogFar: 185,
    sunDisc: "#ffe6d4", sunCol: "#ffccd0", sunI: 1.9, sky: "#9e98c4", ground: "#4a4361", hemiI: 0.62,
    bias: -0.0003, normalBias: 0.02,
  },
  twilight: {
    az: 10, el: 5,
    lit: [1.15, 0.88, 1.18], shade: [0.16, 0.18, 0.34], lift: [0.04, 0.05, 0.11], lambert: 0.24, sideK: 0.78, term: 0.22,
    charTint: [0.92, 0.86, 0.98], charShade: 0.80, charGrad: 0.08, bodyGrad: 0.18, sideTint: [0.78, 0.80, 0.98],
    blob: [0.36, 0.36, 0.50], actorShadow: false,
    top: "#182250", hor: "#c88296", skyCurve: [0.04, 0.48, 0.80], fog: "#5e5078", fogNear: 16, fogFar: 170,
    sunDisc: "#ffd0ba", sunCol: "#e8a0ae", sunI: 1.35, sky: "#565d91", ground: "#2a2842", hemiI: 0.54,
    bias: -0.0003, normalBias: 0.02,
  },
  midnight: {
    az: 0, el: 22,
    lit: [0.76, 0.90, 1.24], shade: [0.11, 0.14, 0.26], lift: [0.03, 0.04, 0.10], lambert: 0.20, sideK: 0.78, term: 0.26,
    charTint: [0.84, 0.90, 1.04], charShade: 0.82, charGrad: 0.08, bodyGrad: 0.16, sideTint: [0.74, 0.82, 1.0],
    blob: [0.28, 0.32, 0.48], actorShadow: false,
    top: "#050918", hor: "#223462", skyCurve: [0.02, 0.40, 0.74], fog: "#131f3d", fogNear: 16, fogFar: 175,
    sunDisc: "#dce8ff", sunCol: "#99b8f5", sunI: 0.95, sky: "#273b69", ground: "#11172a", hemiI: 0.46,
    bias: -0.0003, normalBias: 0.02,
  },
  home: {
    az: 4, el: 9,
    lit: [1.38, 1.12, 1.12], shade: [0.22, 0.24, 0.40], lift: [0.05, 0.05, 0.11], lambert: 0.26, sideK: 0.80, term: 0.20,
    charTint: [0.98, 0.92, 0.92], charShade: 0.84, charGrad: 0.08, bodyGrad: 0.18, sideTint: [0.86, 0.86, 0.98],
    blob: [0.42, 0.42, 0.56], actorShadow: false,
    top: "#101b42", hor: "#f0bca6", skyCurve: [0.04, 0.46, 0.80], fog: "#7d7798", fogNear: 20, fogFar: 195,
    sunDisc: "#ffe5cc", sunCol: "#ffcca8", sunI: 1.75, sky: "#6878ad", ground: "#35334a", hemiI: 0.58,
    bias: -0.0003, normalBias: 0.02,
  },
};

export const DREAM_LOOK: Record<DreamMood, WorldLook> = {
  mist: {
    sky: { c: ["#f2c5be", "#d5a2b8", "#8d7dab", "#53588e", "#2d3566"], e: [0, 5, 13, 26, 48] },
    water: { near: "#313352", mid: "#4b466b", far: "#b994a8", crest: "#f2cfc8", trough: "#22243e", glint: "#ffe8e2", shade: [0.45, 0.46, 0.64] },
    cloud: { lit: "#ffdad2", mid: "#caa0ba", shade: "#756b99" },
    bounce: [0.02, 0.01, 0.02], sat: 0.98,
  },
  twilight: {
    sky: { c: ["#d9939e", "#9d6b94", "#554b82", "#2b2e61", "#11173b"], e: [0, 5, 13, 26, 48] },
    water: { near: "#1d2240", mid: "#2b2c52", far: "#785c82", crest: "#e0a6b0", trough: "#14172e", glint: "#ffd8ce", shade: [0.40, 0.42, 0.62] },
    cloud: { lit: "#f5b8ba", mid: "#966f99", shade: "#423966" },
    bounce: [0.01, 0.01, 0.02], sat: 1.02,
  },
  midnight: {
    sky: { c: ["#344878", "#20305a", "#121d3e", "#090f26", "#040714"], e: [0, 6, 15, 28, 50] },
    water: { near: "#090f24", mid: "#0e1736", far: "#1f305c", crest: "#84a4db", trough: "#050914", glint: "#e8f2ff", shade: [0.32, 0.36, 0.56] },
    cloud: { lit: "#485d8c", mid: "#29395e", shade: "#151e36" },
    bounce: [0.0, 0.0, 0.02], sat: 0.96,
  },
  home: {
    sky: { c: ["#f5cbb4", "#cf9cae", "#716d9e", "#314275", "#0c1533"], e: [0, 5, 12, 24, 46] },
    water: { near: "#1e2747", mid: "#3a3f68", far: "#a88d9c", crest: "#ffe0cc", trough: "#131830", glint: "#fff0de", shade: [0.44, 0.46, 0.64] },
    cloud: { lit: "#ffe2d0", mid: "#b89cb8", shade: "#515682" },
    bounce: [0.02, 0.01, 0.01], sat: 1.04,
  },
};

export const DREAM_GRADES: Record<DreamMood, GradeParams> = {
  mist: {
    ky: [0.015, 0.11, 0.28, 0.60, 0.84, 0.95, 1],
    sat: [0.92, 0.98, 1.02],
    tintS: [0.016, -0.002], tintM: [0.006, 0.002], tintH: [-0.008, 0.006],
    vig: [0.18, 0.42],
  },
  twilight: {
    ky: [0.014, 0.09, 0.26, 0.57, 0.82, 0.94, 1],
    sat: [0.98, 1.04, 1.02],
    tintS: [0.020, -0.006], tintM: [0.008, -0.004], tintH: [-0.010, 0.004],
    vig: [0.22, 0.40],
  },
  midnight: {
    ky: [0.016, 0.09, 0.23, 0.52, 0.78, 0.92, 1],
    sat: [0.96, 1.02, 1.10],
    tintS: [0.024, -0.004], tintM: [0.012, -0.002], tintH: [0.004, 0.004],
    vig: [0.26, 0.36],
  },
  home: {
    ky: [0.015, 0.10, 0.27, 0.59, 0.84, 0.95, 1],
    sat: [1.00, 1.06, 1.06],
    tintS: [0.014, -0.002], tintM: [-0.002, 0.004], tintH: [-0.012, 0.006],
    vig: [0.18, 0.42],
  },
};
