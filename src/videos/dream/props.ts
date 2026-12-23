// Minimalist twilight mirror-lake world for Unfinished Dream:
// - Glass-still lake shader with gentle animated reflections, soft horizon sheen & concentric ripples
// - Weathered minimal wooden pier + rustic mooring posts
// - Warm glowing pier lantern + 3 floating paper water lanterns with shimmering reflection ribbons
// - Two luminous companion stars drifting gently together & blooming on "we happened."
// - Soft twinkling starfield & delicate floating dust/starlight motes
import * as THREE from "three";
import { twoTone } from "../bridge/shade";
import { NOINK } from "../bridge/ink";
import { ctex } from "../bridge/paint";
import { DreamMood } from "./moods";
import { CUE_HAPPENED_F, clamp01, easeOut3 } from "./story";

export type DreamRefs = {
  root: THREE.Group;
  waterMat: THREE.ShaderMaterial;
  pierLanternGlow: THREE.MeshBasicMaterial;
  pierLanternLight: THREE.PointLight;
  pierLanternRefl: THREE.MeshBasicMaterial;
  floatLanterns: { grp: THREE.Group; glow: THREE.MeshBasicMaterial; refl: THREE.MeshBasicMaterial; bx: number; bz: number; phase: number }[];
  starA: THREE.Sprite;
  starB: THREE.Sprite;
  starHalo: THREE.Sprite;
  starHaloMat: THREE.SpriteMaterial;
  stars: THREE.Points;
  starMat: THREE.PointsMaterial;
  motes: THREE.Points;
  motesBase: Float32Array;
  motesMat: THREE.PointsMaterial;
};

const rngSeeded = (seed: number) => {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
};

const glowTex = (name: string, inner: string, mid: string) =>
  ctex(name, 128, 128, (g) => {
    const gr = g.createRadialGradient(64, 64, 2, 64, 64, 62);
    gr.addColorStop(0, inner);
    gr.addColorStop(0.28, mid);
    gr.addColorStop(1, "rgba(255,220,180,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
  });

const crispStarTex = (name: string, tint: string) =>
  ctex(name, 128, 128, (g) => {
    g.clearRect(0, 0, 128, 128);
    // Smooth edge-free exponential glow so no circular halo ring ever appears under Bloom
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 60);
    gr.addColorStop(0.0, "rgba(255,255,255,1)");
    gr.addColorStop(0.08, tint);
    gr.addColorStop(0.22, "rgba(210,226,255,0.22)");
    gr.addColorStop(0.48, "rgba(190,210,255,0.05)");
    gr.addColorStop(1.0, "rgba(180,205,255,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    // Slender horizontal & vertical astronomical diffraction spikes
    g.save();
    g.translate(64, 64);
    const drawRay = (len: number, wid: number) => {
      const rg = g.createLinearGradient(-len, 0, len, 0);
      rg.addColorStop(0.0, "rgba(255,255,255,0)");
      rg.addColorStop(0.44, "rgba(255,255,255,0.68)");
      rg.addColorStop(0.5, "rgba(255,255,255,1)");
      rg.addColorStop(0.56, "rgba(255,255,255,0.68)");
      rg.addColorStop(1.0, "rgba(255,255,255,0)");
      g.fillStyle = rg;
      g.fillRect(-len, -wid * 0.5, len * 2, wid);
    };
    drawRay(60, 2.8);
    g.rotate(Math.PI / 2);
    drawRay(56, 2.8);
    g.restore();
  });

const reflRibbonTex = () =>
  ctex("dr_refl_soft", 64, 256, (g) => {
    const im = g.createImageData(64, 256);
    for (let y = 0; y < 256; y++) {
      const v = y / 255;
      // Fade in slightly right under base, taper gently far away
      const vFade = Math.min(1, v / 0.08) * Math.pow(1 - v, 1.85);
      // Soft broken horizontal shimmer bands
      const wave = 0.58 + 0.42 * Math.sin(y * 0.42) * Math.cos(y * 0.17);
      for (let x = 0; x < 64; x++) {
        const u = (x - 31.5) / 31.5;
        const hFade = Math.exp(-(u * u) / 0.28);
        const a = Math.max(0, Math.min(1, vFade * hFade * wave * 0.82));
        const idx = (y * 64 + x) * 4;
        im.data[idx] = 255;
        im.data[idx + 1] = Math.round(228 - v * 36);
        im.data[idx + 2] = Math.round(168 - v * 46);
        im.data[idx + 3] = Math.round(255 * a);
      }
    }
    g.putImageData(im, 0, 0);
  });

const WATER_VERT = `
varying vec3 vWorld;
varying vec2 vUv;
void main() {
  vUv = uv;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const WATER_FRAG = `
varying vec3 vWorld;
uniform float uTime;
uniform vec3 uNear, uMid, uFar, uGlint;
void main() {
  float d = clamp(length(vWorld.xz) / 145.0, 0.0, 1.0);
  vec3 col = mix(uNear, uMid, smoothstep(0.0, 0.30, d));
  col = mix(col, uFar, smoothstep(0.24, 0.88, d));

  // Glass-still organic lake sheen (cross-modulated waves, zero harsh stripe banding!)
  float w1 = sin(vWorld.z * 0.65 + vWorld.x * 0.28 - uTime * 0.55);
  float w2 = sin(vWorld.z * 1.15 - vWorld.x * 0.42 + uTime * 0.38);
  float w3 = cos(vWorld.x * 0.55 + vWorld.z * 0.22 - uTime * 0.30);
  float ripVal = smoothstep(0.32, 0.96, 0.48 + 0.26 * w1 + 0.16 * w2 + 0.12 * w3);
  float softFade = (1.0 - d * 0.55) * smoothstep(0.02, 0.16, d);

  // Delicate mirror glow column beneath the distant sky
  float centerBand = exp(-(vWorld.x * vWorld.x) / (26.0 + d * 150.0));
  col += uGlint * (0.042 * ripVal * softFade + 0.13 * centerBand * (0.28 + 0.72 * d));
  gl_FragColor = vec4(col, 1.0);
}`;

export function buildDreamScene(parent: THREE.Group): DreamRefs {
  const root = new THREE.Group();
  parent.add(root);
  const rnd = rngSeeded(707);

  // 1. Minimalist glass-still mirror lake plane
  const waterMat = new THREE.ShaderMaterial({
    vertexShader: WATER_VERT,
    fragmentShader: WATER_FRAG,
    uniforms: {
      uTime: { value: 0 },
      uNear: { value: new THREE.Color("#262845") },
      uMid: { value: new THREE.Color("#3c395c") },
      uFar: { value: new THREE.Color("#a8869a") },
      uGlint: { value: new THREE.Color("#ffe6dc") },
    },
  });
  const lake = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), waterMat);
  lake.rotation.x = -Math.PI / 2;
  lake.position.set(0, 0, -90);
  lake.layers.set(NOINK);
  root.add(lake);

  // Subtle soft distant horizon island/mist line (very minimal low silhouette so sky dominates!)
  const mistIsleMat = twoTone(new THREE.MeshLambertMaterial({ color: "#2d2f4f" }), 0.5);
  for (const [ix, iz, r, h] of [[-46, -108, 36, 5.2], [52, -118, 42, 6.2], [2, -135, 58, 3.6]]) {
    const isle = new THREE.Mesh(new THREE.ConeGeometry(r, h, 9), mistIsleMat);
    isle.position.set(ix, h * 0.25 - 1.2, iz);
    isle.scale.set(1.5, 1.0, 0.5);
    isle.layers.set(NOINK);
    root.add(isle);
  }

  // 2. Minimal weathered wooden pier extending gently into still water (z = +8.5 -> z = 0.0)
  const woodTop = twoTone(new THREE.MeshLambertMaterial({ color: "#765d50" }), 0.85);
  const woodDark = twoTone(new THREE.MeshLambertMaterial({ color: "#4d3c36" }), 0.75);
  const pier = new THREE.Group();
  for (let i = 0; i < 24; i++) {
    const pz = 0.14 + i * 0.36;
    const plank = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.075, 0.31), woodTop);
    plank.position.set(0, 0.52, pz);
    plank.rotation.y = (rnd() - 0.5) * 0.016;
    plank.castShadow = true;
    plank.receiveShadow = true;
    pier.add(plank);
  }
  // Pier support posts descending straight into the water
  for (const pz of [0.35, 2.55, 4.95, 7.35]) {
    for (const px of [-0.72, 0.72]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.085, 1.15, 7), woodDark);
      post.position.set(px, 0.16, pz);
      post.castShadow = true;
      pier.add(post);
      // Soft dark reflection hint below post
      const refl = new THREE.Mesh(
        new THREE.PlaneGeometry(0.16, 1.4),
        new THREE.MeshBasicMaterial({ color: "#0b0e1e", transparent: true, opacity: 0.35, depthWrite: false }),
      );
      refl.rotation.x = -Math.PI / 2;
      refl.position.set(px, 0.008, pz - 0.65);
      refl.layers.set(NOINK);
      pier.add(refl);
    }
  }
  root.add(pier);

  // 3. Warm glowing paper pier lantern resting right beside the quiet figure
  const pl = new THREE.Group();
  pl.position.set(0.56, 0.56, 0.32);
  const frameMat = twoTone(new THREE.MeshLambertMaterial({ color: "#2d2530" }), 0.7);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.05, 8), frameMat);
  base.position.y = 0.025;
  pl.add(base);
  const pierLanternGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.65, 0.85) });
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.086, 0.086, 0.21, 8), pierLanternGlow);
  glass.position.y = 0.15;
  pl.add(glass);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.135, 0.10, 8), frameMat);
  cap.position.y = 0.30;
  pl.add(cap);
  const pierLanternLight = new THREE.PointLight("#ffc278", 1.8, 6.0, 1.5);
  pierLanternLight.position.y = 0.22;
  pl.add(pierLanternLight);
  root.add(pl);

  // Soft shimmering vertical reflection ribbon under pier lantern on lake surface
  const rt = reflRibbonTex();
  const pierLanternRefl = new THREE.MeshBasicMaterial({
    map: rt,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const pReflMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 4.4), pierLanternRefl);
  pReflMesh.rotation.x = -Math.PI / 2;
  pReflMesh.position.set(0.56, 0.015, -1.8);
  pReflMesh.layers.set(NOINK);
  root.add(pReflMesh);

  // 4. Three tiny glowing paper lanterns floating peacefully out on the mirror lake
  const floatLanterns: DreamRefs["floatLanterns"] = [];
  const flCoords: [number, number][] = [[-2.4, -5.8], [2.8, -8.5], [-0.55, -13.5]];
  flCoords.forEach(([fx, fz], i) => {
    const grp = new THREE.Group();
    grp.position.set(fx, 0.04, fz);
    const flBase = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.14, 0.03, 8), frameMat);
    const glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.55, 0.85) });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.10, 0.22, 8), glow);
    body.position.y = 0.13;
    grp.add(flBase, body);
    const refl = new THREE.MeshBasicMaterial({
      map: rt,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const rMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 3.0), refl);
    rMesh.rotation.x = -Math.PI / 2;
    rMesh.position.set(0, -0.02, 1.4);
    rMesh.layers.set(NOINK);
    grp.add(rMesh);
    grp.layers.set(NOINK);
    body.layers.set(NOINK);
    flBase.layers.set(NOINK);
    root.add(grp);
    floatLanterns.push({ grp, glow, refl, bx: fx, bz: fz, phase: i * 1.9 });
  });

  // 5. Two luminous hero companion stars high above the horizon (crisp 4-point star sparkles!)
  const sTex = glowTex("dr_star_hero", "rgba(255,255,255,1)", "rgba(210,228,255,0.85)");
  const crispCool = crispStarTex("dr_star_cool", "rgba(205,228,255,0.85)");
  const crispWarm = crispStarTex("dr_star_warm", "rgba(255,226,192,0.85)");
  const starA = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: crispCool, color: new THREE.Color(1.85, 1.95, 2.2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }),
  );
  const starB = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: crispWarm, color: new THREE.Color(2.15, 1.92, 1.68), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }),
  );
  const starHaloMat = new THREE.SpriteMaterial({
    map: glowTex("dr_star_halo", "rgba(255,244,225,0.45)", "rgba(185,212,255,0.16)"),
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const starHalo = new THREE.Sprite(starHaloMat);
  starA.layers.set(NOINK);
  starB.layers.set(NOINK);
  starHalo.layers.set(NOINK);
  root.add(starA, starB, starHalo);

  // 6. Quiet twinkling starfield spanning the immense open sky
  const STAR_COUNT = 320;
  const stPos = new Float32Array(STAR_COUNT * 3);
  for (let i = 0; i < STAR_COUNT; i++) {
    const theta = (rnd() - 0.5) * Math.PI * 1.1;
    const phi = 0.07 + rnd() * 1.18;
    const r = 190 + rnd() * 40;
    stPos[i * 3] = Math.sin(theta) * Math.cos(phi) * r;
    stPos[i * 3 + 1] = Math.sin(phi) * r + 8;
    stPos[i * 3 + 2] = -Math.cos(theta) * Math.cos(phi) * r;
  }
  const stGeo = new THREE.BufferGeometry();
  stGeo.setAttribute("position", new THREE.BufferAttribute(stPos, 3));
  const starMat = new THREE.PointsMaterial({
    map: sTex,
    size: 2.8,
    color: new THREE.Color(1.3, 1.4, 1.8),
    transparent: true,
    opacity: 0.25,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const stars = new THREE.Points(stGeo, starMat);
  stars.layers.set(NOINK);
  root.add(stars);

  // 7. Delicate drifting dust / starlight bokeh motes floating softly over the water
  const MOTE_COUNT = 46;
  const mPos = new Float32Array(MOTE_COUNT * 3);
  const motesBase = new Float32Array(MOTE_COUNT * 3);
  for (let i = 0; i < MOTE_COUNT; i++) {
    const mx = (rnd() - 0.5) * 9.0;
    const my = 0.35 + rnd() * 4.4;
    const mz = -rnd() * 11.0 + 3.0;
    motesBase[i * 3] = mx;
    motesBase[i * 3 + 1] = my;
    motesBase[i * 3 + 2] = mz;
    mPos[i * 3] = mx;
    mPos[i * 3 + 1] = my;
    mPos[i * 3 + 2] = mz;
  }
  const mGeo = new THREE.BufferGeometry();
  mGeo.setAttribute("position", new THREE.BufferAttribute(mPos, 3));
  const motesMat = new THREE.PointsMaterial({
    map: glowTex("dr_mote", "rgba(255,245,220,0.95)", "rgba(255,212,168,0.55)"),
    size: 0.14,
    color: new THREE.Color(1.75, 1.55, 1.25),
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const motes = new THREE.Points(mGeo, motesMat);
  motes.layers.set(NOINK);
  root.add(motes);

  return {
    root,
    waterMat,
    pierLanternGlow,
    pierLanternLight,
    pierLanternRefl,
    floatLanterns,
    starA,
    starB,
    starHalo,
    starHaloMat,
    stars,
    starMat,
    motes,
    motesBase,
    motesMat,
  };
}

export function updateDreamMotion(refs: DreamRefs, frame: number, mood: DreamMood) {
  const t = frame / 30;
  refs.waterMat.uniforms.uTime.value = t;

  // Lantern soft candlelight breath
  const flick = 0.93 + 0.07 * Math.sin(t * 4.8) * Math.sin(t * 1.9 + 0.8);
  const boost = mood === "midnight" ? 1.28 : mood === "twilight" ? 1.12 : mood === "home" ? 1.08 : 0.85;
  refs.pierLanternGlow.color.setRGB(2.4 * boost * flick, 1.65 * boost * flick, 0.85 * boost * flick);
  refs.pierLanternLight.intensity = 1.65 * boost * flick;
  refs.pierLanternRefl.opacity = (mood === "midnight" ? 0.82 : 0.56) * flick;

  // Floating water lanterns drifting very gently
  for (const fl of refs.floatLanterns) {
    fl.grp.position.x = fl.bx + Math.sin(t * 0.28 + fl.phase) * 0.45;
    fl.grp.position.y = 0.04 + Math.sin(t * 1.3 + fl.phase) * 0.015;
    fl.grp.position.z = fl.bz - t * 0.06;
    const fFlick = 0.92 + 0.08 * Math.sin(t * 3.8 + fl.phase);
    fl.glow.color.setRGB(2.1 * boost * fFlick, 1.48 * boost * fFlick, 0.82 * boost * fFlick);
    fl.refl.opacity = (mood === "midnight" ? 0.65 : 0.44) * fFlick;
  }

  // Twin hero companion stars gently drift closer across the poem & bloom right on "we happened."
  const approach = easeOut3(clamp01(frame / CUE_HAPPENED_F));
  const sep = 15.5 - 8.2 * approach; // delicate close pair without overlapping blobs
  const starY = 58 + Math.sin(t * 0.25) * 1.2;
  const starZ = -148;
  refs.starA.position.set(-sep * 0.5, starY + 2.2, starZ);
  refs.starB.position.set(sep * 0.5, starY - 1.6, starZ);

  const hapGlow = frame >= CUE_HAPPENED_F ? Math.exp(-(frame - CUE_HAPPENED_F) / 55) : 0;
  const baseVis = mood === "mist" ? 0.58 : mood === "twilight" ? 0.85 : 1.0;
  const sSize = 10.5 + 3.2 * approach + 7.5 * hapGlow;
  refs.starA.scale.set(sSize, sSize, 1);
  refs.starB.scale.set(sSize * 0.90, sSize * 0.90, 1);
  (refs.starA.material as THREE.SpriteMaterial).opacity = baseVis;
  (refs.starB.material as THREE.SpriteMaterial).opacity = baseVis;

  // Delicate ambient radiance between the twin stars right on "we happened."
  refs.starHalo.position.set(0, starY + 0.3, starZ - 1);
  const hSize = 32 + 28 * hapGlow + 8 * approach;
  refs.starHalo.scale.set(hSize, hSize, 1);
  refs.starHaloMat.opacity = mood === "mist" ? 0.08 : 0.16 + 0.34 * hapGlow;

  // Starfield fades seamlessly in
  const sOp =
    mood === "mist" ? 0.18 : mood === "twilight" ? 0.52 : mood === "midnight" ? 0.96 : 0.68;
  refs.starMat.opacity = sOp;
  refs.stars.rotation.y = t * 0.004;

  // Rising delicate dust/starlight motes
  const attr = refs.motes.geometry.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < attr.count; i++) {
    const bx = refs.motesBase[i * 3];
    const by = refs.motesBase[i * 3 + 1];
    const bz = refs.motesBase[i * 3 + 2];
    const lift = (t * 0.16 + i * 0.43) % 3.6;
    attr.setXYZ(i, bx + Math.sin(t * 0.6 + i) * 0.28, by + lift * 0.5, bz + Math.cos(t * 0.5 + i) * 0.22);
  }
  attr.needsUpdate = true;
  refs.motesMat.opacity = mood === "midnight" ? 0.78 : 0.46;
}
