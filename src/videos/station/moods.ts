// Dynamic per-beat lighting, sky-dome gradient & display-referred color grade presets for StationShort.
// Never monotone: flows across golden -> day -> noon -> day -> golden -> overcast -> dusk -> night -> dawn.
import { LightPreset, WorldLook, LIGHTS, LOOK } from "../bridge/lights";
import { GradeParams, GRADE_DAY2, GRADE_GOLDEN2 } from "../bridge/grade";
import { LightMood } from "./story";

export const STATION_LIGHTS: Record<LightMood, LightPreset> = {
  golden: {
    ...LIGHTS.golden,
    az: 24, el: 14,
    lit: [1.58, 1.28, 0.96], shade: [0.34, 0.29, 0.44], lift: [0.10, 0.07, 0.13],
    charTint: [1.0, 0.94, 0.86], charShade: 0.88, sideTint: [0.92, 0.88, 0.95],
    top: "#4e4788", hor: "#ffaf6e", fog: "#f0a97a", fogNear: 28, fogFar: 260,
    sunDisc: "#ffd79c", sunCol: "#ffbe7d", sunI: 3.1, hemiI: 0.72,
  },
  day: {
    ...LIGHTS.day,
    az: 52, el: 46,
    fogNear: 30, fogFar: 290,
  },
  noon: {
    az: 30, el: 58,
    lit: [1.68, 1.54, 1.26], shade: [0.34, 0.32, 0.40], lift: [0.07, 0.06, 0.09], lambert: 0.36, sideK: 0.84, term: 0.18,
    charTint: [1.0, 0.96, 0.89], charShade: 0.85, charGrad: 0.08, bodyGrad: 0.22, sideTint: [0.95, 0.92, 0.89],
    blob: [0.58, 0.55, 0.57], actorShadow: false,
    top: "#2f74bd", hor: "#ffe4b5", skyCurve: [0.05, 0.55, 0.8], fog: "#f0d7b0", fogNear: 34, fogFar: 310, sunDisc: "#fff3c8",
    sunCol: "#ffebaf", sunI: 3.3, sky: "#f5e9d4", ground: "#b8956a", hemiI: 0.6,
    bias: -0.0003, normalBias: 0.02,
  },
  overcast: {
    az: 120, el: 50,
    lit: [1.16, 1.22, 1.32], shade: [0.42, 0.46, 0.56], lift: [0.08, 0.09, 0.12], lambert: 0.24, sideK: 0.90, term: 0.32,
    charTint: [0.90, 0.93, 0.99], charShade: 0.92, charGrad: 0.05, bodyGrad: 0.14, sideTint: [0.87, 0.91, 0.96],
    blob: [0.64, 0.68, 0.74], actorShadow: false,
    top: "#627992", hor: "#c0cddb", skyCurve: [0.0, 0.4, 0.6], fog: "#c0cddb", fogNear: 22, fogFar: 250, sunDisc: "#000000",
    sunCol: "#dfe8f2", sunI: 1.75, sky: "#cad5e2", ground: "#848c96", hemiI: 0.78,
    bias: -0.00025, normalBias: 0.015,
  },
  dusk: {
    az: 12, el: 6,
    lit: [1.35, 0.96, 1.12], shade: [0.22, 0.20, 0.38], lift: [0.05, 0.04, 0.09], lambert: 0.28, sideK: 0.78, term: 0.22,
    charTint: [0.96, 0.85, 0.92], charShade: 0.80, charGrad: 0.10, bodyGrad: 0.20, sideTint: [0.82, 0.78, 0.96],
    blob: [0.45, 0.42, 0.56], actorShadow: false,
    top: "#22295a", hor: "#d87c76", skyCurve: [0.04, 0.5, 0.75], fog: "#73587d", fogNear: 20, fogFar: 220, sunDisc: "#ff9b75",
    sunCol: "#ff9d7a", sunI: 1.45, sky: "#68588f", ground: "#453952", hemiI: 0.58,
    bias: -0.00025, normalBias: 0.02,
  },
  night: {
    az: 135, el: 34,
    lit: [0.78, 0.92, 1.24], shade: [0.16, 0.18, 0.32], lift: [0.04, 0.05, 0.10], lambert: 0.22, sideK: 0.80, term: 0.26,
    charTint: [0.85, 0.90, 1.02], charShade: 0.82, charGrad: 0.08, bodyGrad: 0.16, sideTint: [0.78, 0.84, 0.98],
    blob: [0.38, 0.42, 0.55], actorShadow: false,
    top: "#0e1530", hor: "#2a3b68", skyCurve: [0.0, 0.4, 0.7], fog: "#1e2948", fogNear: 18, fogFar: 200, sunDisc: "#dce8ff",
    sunCol: "#9db8f2", sunI: 1.05, sky: "#334775", ground: "#1c2235", hemiI: 0.52,
    bias: -0.00025, normalBias: 0.02,
  },
  dawn: {
    az: 16, el: 9,
    lit: [1.42, 1.18, 1.08], shade: [0.28, 0.30, 0.46], lift: [0.06, 0.06, 0.10], lambert: 0.30, sideK: 0.82, term: 0.20,
    charTint: [1.0, 0.92, 0.88], charShade: 0.84, charGrad: 0.08, bodyGrad: 0.18, sideTint: [0.90, 0.88, 0.98],
    blob: [0.52, 0.52, 0.62], actorShadow: false,
    top: "#334a85", hor: "#f5b89a", skyCurve: [0.05, 0.55, 0.8], fog: "#9ea2be", fogNear: 24, fogFar: 250, sunDisc: "#ffdcb8",
    sunCol: "#ffc79a", sunI: 1.85, sky: "#9aa8d4", ground: "#5c5368", hemiI: 0.64,
    bias: -0.00025, normalBias: 0.02,
  },
};

export const STATION_LOOK: Record<LightMood, WorldLook> = {
  golden: LOOK.golden,
  day: LOOK.day,
  noon: {
    sky: { c: ["#ffe4b5", "#f7cc96", "#88b6e0", "#4584cc", "#2662b2"], e: [0, 4, 11, 22, 44] },
    water: { near: "#259fb0", mid: "#1d7aa8", far: "#1b598f", crest: "#a5e8ef", trough: "#12436e", glint: "#fff6d8", shade: [0.54, 0.54, 0.66] },
    cloud: { lit: "#fffaf0", mid: "#f0e3d0", shade: "#cfc6cb" },
    bounce: [0.03, 0.02, 0.0], sat: 1.12,
  },
  overcast: {
    sky: { c: ["#c0cddb", "#aebdcd", "#8fa2b6", "#7489a0", "#5d738c"], e: [0, 4, 10, 20, 40] },
    water: { near: "#4c7a8a", mid: "#426c7d", far: "#3b5f70", crest: "#8bb0bd", trough: "#2d4c59", glint: "#dce5ed", shade: [0.6, 0.64, 0.7] },
    cloud: { lit: "#dce3ea", mid: "#bfcbd6", shade: "#96a4b5" },
    bounce: [0, 0, 0], sat: 0.84,
  },
  dusk: {
    sky: { c: ["#e2867b", "#b96782", "#6b4d82", "#3b356e", "#1d224f"], e: [0, 4, 11, 22, 42] },
    water: { near: "#3e466e", mid: "#31375c", far: "#252947", crest: "#d99290", trough: "#1a1e38", glint: "#ffc59e", shade: [0.46, 0.44, 0.64] },
    cloud: { lit: "#f5b8a4", mid: "#b07f99", shade: "#644f7a" },
    bounce: [0.02, 0.01, 0.03], sat: 1.06,
  },
  night: {
    sky: { c: ["#2b3d6b", "#22325a", "#1a2547", "#131b38", "#0c1229"], e: [0, 5, 12, 24, 45] },
    water: { near: "#1d2c4f", mid: "#172340", far: "#111b33", crest: "#7c99cf", trough: "#0c1224", glint: "#e0ebff", shade: [0.35, 0.40, 0.60] },
    cloud: { lit: "#5a709c", mid: "#3d4e73", shade: "#26324f" },
    bounce: [0.0, 0.01, 0.03], sat: 0.92,
  },
  dawn: {
    sky: { c: ["#f7bf9c", "#e8a59e", "#9a95c4", "#596ba6", "#31437a"], e: [0, 4, 11, 22, 42] },
    water: { near: "#54729e", mid: "#425c85", far: "#34496e", crest: "#f2c6ae", trough: "#263554", glint: "#ffe8d4", shade: [0.5, 0.52, 0.68] },
    cloud: { lit: "#ffe0cc", mid: "#d8b4bc", shade: "#8b82aa" },
    bounce: [0.02, 0.01, 0.02], sat: 1.05,
  },
};

export const STATION_GRADES: Record<LightMood, GradeParams> = {
  golden: GRADE_GOLDEN2,
  day: GRADE_DAY2,
  noon: {
    ky: [0, 0.095, 0.27, 0.61, 0.85, 0.955, 1],
    sat: [1.0, 1.1, 1.08],
    tintS: [0.008, 0.006], tintM: [-0.006, 0.005], tintH: [-0.01, 0.008],
    vig: [0.14, 0.45],
  },
  overcast: {
    ky: [0.01, 0.11, 0.28, 0.56, 0.80, 0.93, 1],
    sat: [0.90, 0.86, 0.90],
    tintS: [0.016, -0.004], tintM: [0.009, -0.004], tintH: [0.004, 0],
    vig: [0.14, 0.48],
  },
  dusk: {
    ky: [0.01, 0.09, 0.25, 0.58, 0.82, 0.94, 1],
    sat: [1.05, 1.08, 1.02],
    tintS: [0.018, -0.006], tintM: [0.006, -0.004], tintH: [-0.01, 0.004],
    vig: [0.18, 0.42],
  },
  night: {
    ky: [0.015, 0.09, 0.23, 0.52, 0.78, 0.92, 1],
    sat: [0.94, 0.98, 1.04],
    tintS: [0.022, -0.004], tintM: [0.012, -0.002], tintH: [0.005, 0.002],
    vig: [0.22, 0.38],
  },
  dawn: {
    ky: [0.01, 0.10, 0.27, 0.59, 0.83, 0.95, 1],
    sat: [1.02, 1.08, 1.06],
    tintS: [0.012, -0.002], tintM: [-0.004, 0.004], tintH: [-0.01, 0.006],
    vig: [0.15, 0.44],
  },
};
