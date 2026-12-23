// Four dynamic per-beat lighting & color-grade presets for SampleShort:
// - day: crisp cool London morning (#3e7fd2 -> #b8d0ec)
// - noon: scorching midday heatwave (#2d6fb8 -> #ffe3b0 horizon, blazing HDR sun)
// - overcast: neutral comedic deadpan London slate (#7a8fa6 -> #c8d3de)
// - golden: saturated Las Vegas desert sunset (#6a3e72 -> #ffaf6e horizon, violet-blue shadows)
import { LightPreset, WorldLook, LIGHTS, LOOK } from "../bridge/lights";
import { GradeParams, GRADE_DAY2, GRADE_GOLDEN2 } from "../bridge/grade";
import { LightMood } from "./story";

export const SAMPLE_LIGHTS: Record<LightMood, LightPreset> = {
  day: LIGHTS.day,
  noon: {
    az: 35, el: 58,
    lit: [1.72, 1.54, 1.24], shade: [0.34, 0.31, 0.38], lift: [0.07, 0.06, 0.09], lambert: 0.38, sideK: 0.84, term: 0.18,
    charTint: [1.0, 0.96, 0.88], charShade: 0.85, charGrad: 0.08, bodyGrad: 0.22, sideTint: [0.95, 0.91, 0.89],
    blob: [0.58, 0.54, 0.56], actorShadow: false,
    top: "#2d6fb8", hor: "#ffe2ad", skyCurve: [0.05, 0.55, 0.8], fog: "#f2d6ab", fogNear: 35, fogFar: 340, sunDisc: "#fff2c6",
    sunCol: "#ffeaad", sunI: 3.6, sky: "#f5e8d0", ground: "#b89668", hemiI: 0.6,
    bias: -0.0003, normalBias: 0.02,
  },
  overcast: {
    az: 135, el: 55,
    lit: [1.22, 1.26, 1.32], shade: [0.46, 0.49, 0.56], lift: [0.08, 0.09, 0.12], lambert: 0.25, sideK: 0.90, term: 0.32,
    charTint: [0.93, 0.95, 0.99], charShade: 0.92, charGrad: 0.05, bodyGrad: 0.14, sideTint: [0.89, 0.92, 0.96],
    blob: [0.68, 0.70, 0.74], actorShadow: false,
    top: "#70869e", hor: "#c8d3de", skyCurve: [0.0, 0.4, 0.6], fog: "#c8d3de", fogNear: 25, fogFar: 280, sunDisc: "#000000",
    sunCol: "#e6eef7", sunI: 1.9, sky: "#cfd9e4", ground: "#8e949c", hemiI: 0.75,
    bias: -0.00025, normalBias: 0.015,
  },
  golden: {
    ...LIGHTS.golden,
    top: "#5a3875", hor: "#ffba75", fog: "#f0a278", sunDisc: "#ffd59e",
  },
};

export const SAMPLE_LOOK: Record<LightMood, WorldLook> = {
  day: LOOK.day,
  noon: {
    sky: { c: ["#ffe4b5", "#f7cc96", "#88b6e0", "#4584cc", "#2662b2"], e: [0, 4, 11, 22, 44] },
    water: { near: "#259fb0", mid: "#1d7aa8", far: "#1b598f", crest: "#a5e8ef", trough: "#12436e", glint: "#fff6d8", shade: [0.54, 0.54, 0.66] },
    cloud: { lit: "#fffaf0", mid: "#f0e3d0", shade: "#cfc6cb" },
    bounce: [0.03, 0.02, 0.0],
    sat: 1.12,
  },
  overcast: {
    sky: { c: ["#c8d3de", "#b3c1cf", "#93a5b8", "#7a8fa6", "#667c94"], e: [0, 4, 10, 20, 40] },
    water: { near: "#4c7a8a", mid: "#426c7d", far: "#3b5f70", crest: "#8bb0bd", trough: "#2d4c59", glint: "#dce5ed", shade: [0.6, 0.64, 0.7] },
    cloud: { lit: "#dce3ea", mid: "#c0cbd6", shade: "#9aa8b8" },
    bounce: [0, 0, 0],
    sat: 0.82,
  },
  golden: LOOK.golden,
};

export const SAMPLE_GRADES: Record<LightMood, GradeParams> = {
  day: GRADE_DAY2,
  noon: {
    ky: [0, 0.095, 0.27, 0.61, 0.85, 0.955, 1],
    sat: [1.0, 1.1, 1.08],
    tintS: [0.008, 0.006], tintM: [-0.006, 0.005], tintH: [-0.01, 0.008],
    vig: [0.14, 0.45],
  },
  overcast: {
    ky: [0.01, 0.11, 0.28, 0.56, 0.80, 0.93, 1],
    sat: [0.90, 0.88, 0.92],
    tintS: [0.015, -0.003], tintM: [0.008, -0.004], tintH: [0.004, 0],
    vig: [0.12, 0.48],
  },
  golden: GRADE_GOLDEN2,
};
