// Stylized 3D hilltop mound world for PeaceShort:
// - Sculpted lush grassy mound with a gentle ridge/hollow crest
// - Distant layered mountain silhouettes receding into atmospheric fog
// - Weathered wooden bench beside the boy + glowing brass glass lantern (HDR bloom!)
// - Lone curved hillside tree with swaying painted foliage puffs
// - 420+ instanced animated swaying grass blades & wildflowers
// - Gliding birds, twinkling stars + faint constellations, and rising pollen/fireflies
import * as THREE from "three";
import { twoTone } from "../bridge/shade";
import { NOINK } from "../bridge/ink";
import { ctex } from "../bridge/paint";

export type PeaceRefs = {
  root: THREE.Group;
  moundMat: THREE.MeshLambertMaterial;
  grassInst: THREE.InstancedMesh;
  grassBase: { x: number; y: number; z: number; h: number; lean: number; phase: number; rotY: number }[];
  treeCrown: THREE.Group;
  lanternGlow: THREE.MeshBasicMaterial;
  lanternLight: THREE.PointLight;
  birds: THREE.Group[];
  fireflies: THREE.Points;
  fireflyMat: THREE.PointsMaterial;
  fireflyBase: Float32Array;
  stars: THREE.Points;
  starMat: THREE.PointsMaterial;
  constellations: THREE.LineSegments;
  constMat: THREE.LineBasicMaterial;
  mountainMats: THREE.MeshLambertMaterial[];
};

const rngSeeded = (seed: number) => {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
};

// Analytical height of the peaceful hilltop mound so grass, bench, lantern & boy anchor perfectly!
export function moundHeight(x: number, z: number): number {
  const r2 = (x * x) / 30.0 + (z * z) / 22.0;
  const main = 2.25 * Math.exp(-r2);
  // Subtle grassy ridge crest running left-right (gives a gentle mound/trench silhouette!)
  const ridge = 0.22 * Math.exp(-((z + 0.35) ** 2) / 2.2) * Math.exp(-(x * x) / 38.0);
  const undul = 0.08 * Math.sin(x * 0.55) * Math.cos(z * 0.5) * Math.exp(-r2 * 0.5);
  return main + ridge + undul - 0.12;
}

const glowTex = () =>
  ctex("pc_firefly", 64, 64, (g) => {
    const gr = g.createRadialGradient(32, 32, 2, 32, 32, 30);
    gr.addColorStop(0, "rgba(255,250,210,1)");
    gr.addColorStop(0.32, "rgba(255,222,128,0.85)");
    gr.addColorStop(1, "rgba(255,190,80,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
  });

const starTex = () =>
  ctex("pc_star", 64, 64, (g) => {
    const gr = g.createRadialGradient(32, 32, 1, 32, 32, 28);
    gr.addColorStop(0, "rgba(255,255,255,1)");
    gr.addColorStop(0.25, "rgba(225,236,255,0.85)");
    gr.addColorStop(1, "rgba(180,210,255,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
  });

export function buildPeaceScene(parent: THREE.Group): PeaceRefs {
  const root = new THREE.Group();
  parent.add(root);
  const rnd = rngSeeded(108);

  // 1. Sculpted grassy hilltop mound + valley plane
  const mGeo = new THREE.PlaneGeometry(58, 50, 72, 64);
  mGeo.rotateX(-Math.PI / 2);
  const pos = mGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    pos.setY(i, moundHeight(x, z));
  }
  mGeo.computeVertexNormals();
  const moundMat = twoTone(new THREE.MeshLambertMaterial({ color: "#5e8c54" }), 0.85);
  const mound = new THREE.Mesh(mGeo, moundMat);
  mound.receiveShadow = true;
  root.add(mound);

  // Wide subtle outer floor so fog meets horizon cleanly
  const floorMat = twoTone(new THREE.MeshLambertMaterial({ color: "#446348" }), 0.8);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(280, 36), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.18;
  root.add(floor);

  // 2. Layered distant hills/mountains (3 depth rings)
  const mountainMats: THREE.MeshLambertMaterial[] = [];
  const ringConfigs = [
    { dist: 58, h: 11, col: "#4d6b5e", n: 16, spread: 135 },
    { dist: 96, h: 19, col: "#455a6e", n: 18, spread: 210 },
    { dist: 145, h: 28, col: "#3c4b69", n: 16, spread: 290 },
  ];
  for (const rc of ringConfigs) {
    const mat = twoTone(new THREE.MeshLambertMaterial({ color: rc.col }), 0.6);
    mountainMats.push(mat);
    for (let i = 0; i < rc.n; i++) {
      const a = ((i / (rc.n - 1)) - 0.5) * Math.PI * 1.15;
      const dist = rc.dist + (rnd() - 0.5) * 18;
      const h = rc.h * (0.65 + rnd() * 0.72);
      const rad = h * (1.5 + rnd() * 0.8);
      const hill = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 7), mat);
      hill.position.set(Math.sin(a) * dist, h * 0.36 - 2.0, -Math.cos(a) * dist);
      hill.rotation.y = rnd() * Math.PI;
      hill.scale.set(1.25 + rnd() * 0.4, 1, 0.72);
      root.add(hill);
    }
  }

  // 3. Weathered wooden bench sitting firmly on mound crest slightly right of boy
  const bench = new THREE.Group();
  const bx = 1.02, bz = -0.08;
  const by = moundHeight(bx, bz);
  bench.position.set(bx, by - 0.04, bz);
  bench.rotation.y = -0.26;
  bench.scale.setScalar(0.84);
  const woodMat = twoTone(new THREE.MeshLambertMaterial({ color: "#8c6548" }), 0.85);
  const woodDark = twoTone(new THREE.MeshLambertMaterial({ color: "#5e4332" }), 0.75);
  // Legs
  for (const lx of [-0.62, 0.62]) {
    for (const lz of [-0.18, 0.18]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.48, 0.08), woodDark);
      leg.position.set(lx, 0.22, lz);
      leg.castShadow = true;
      leg.receiveShadow = true;
      bench.add(leg);
    }
    // Backrest support post
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.62, 0.075), woodDark);
    post.position.set(lx, 0.68, 0.20);
    post.rotation.x = 0.14;
    post.castShadow = true;
    bench.add(post);
  }
  // Seat planks
  for (const sz of [-0.14, 0.0, 0.14]) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.055, 0.12), woodMat);
    plank.position.set(0, 0.46, sz);
    plank.castShadow = true;
    plank.receiveShadow = true;
    bench.add(plank);
  }
  // Backrest slats
  for (const sy of [0.68, 0.86]) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.11, 0.045), woodMat);
    slat.position.set(0, sy, 0.21 + (sy - 0.68) * 0.16);
    slat.rotation.x = 0.14;
    slat.castShadow = true;
    bench.add(slat);
  }
  root.add(bench);

  // 4. Diegetic warm glowing brass/glass lantern tucked near the boy & bench edge
  const lx = 0.56, lz = 0.26;
  const ly = moundHeight(lx, lz);
  const lantern = new THREE.Group();
  lantern.position.set(lx, ly - 0.01, lz);
  const ironMat = twoTone(new THREE.MeshLambertMaterial({ color: "#342c36" }), 0.7);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.06, 8), ironMat);
  base.position.y = 0.03;
  base.castShadow = true;
  lantern.add(base);
  const lanternGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.65, 0.72) }); // HDR bloom!
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.20, 8), lanternGlow);
  glass.position.y = 0.16;
  lantern.add(glass);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.135, 0.11, 8), ironMat);
  cap.position.y = 0.31;
  cap.castShadow = true;
  lantern.add(cap);
  const lanternLight = new THREE.PointLight("#ffbe6e", 0.9, 5.5, 1.6);
  lanternLight.position.y = 0.22;
  lantern.add(lanternLight);
  root.add(lantern);

  // 5. Lone curved poetic hillside tree framing upper-left sky
  const tree = new THREE.Group();
  const tx = -4.2, tz = -4.6;
  tree.position.set(tx, moundHeight(tx, tz) - 0.1, tz);
  const barkMat = twoTone(new THREE.MeshLambertMaterial({ color: "#594136" }), 0.8);
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.32, 1.5, 0.08),
    new THREE.Vector3(0.88, 2.85, 0.16),
    new THREE.Vector3(1.12, 3.6, 0.10),
  ]);
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 12, 0.18, 7, false), barkMat);
  trunk.castShadow = true;
  tree.add(trunk);

  const treeCrown = new THREE.Group();
  treeCrown.position.set(1.05, 3.45, 0.12);
  const leafCols = ["#46704c", "#588758", "#6da162"];
  const puffs: [number, number, number, number][] = [
    [0.0, 0.35, 0.0, 1.32],
    [-0.95, 0.05, 0.18, 1.02],
    [0.95, -0.02, -0.15, 0.98],
    [0.35, 0.88, 0.12, 0.95],
    [-0.45, 0.72, -0.22, 0.88],
    [1.35, 0.38, 0.22, 0.76],
  ];
  puffs.forEach(([px, py, pz, r], i) => {
    const lm = twoTone(new THREE.MeshLambertMaterial({ color: leafCols[i % leafCols.length] }), 0.85);
    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), lm);
    puff.position.set(px, py, pz);
    puff.scale.set(1.15, 0.78, 1.0);
    puff.castShadow = true;
    treeCrown.add(puff);
  });
  tree.add(treeCrown);
  root.add(tree);

  // 6. Instanced swaying grass blades carpeting the mound (full soft meadow tufts!)
  const GRASS_COUNT = 820;
  const gBladeGeo = new THREE.ConeGeometry(0.028, 0.28, 3);
  gBladeGeo.translate(0, 0.14, 0);
  const gMat = twoTone(new THREE.MeshLambertMaterial({ color: "#7aa864" }), 0.92);
  const grassInst = new THREE.InstancedMesh(gBladeGeo, gMat, GRASS_COUNT);
  grassInst.layers.set(NOINK); // keep delicate blades soft, no heavy black ink rectangles
  const grassBase: PeaceRefs["grassBase"] = [];
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  for (let i = 0; i < GRASS_COUNT; i++) {
    const a = rnd() * Math.PI * 2;
    const rad = 0.48 + Math.sqrt(rnd()) * 8.2;
    const gx = Math.cos(a) * rad * 1.15;
    const gz = Math.sin(a) * rad * 0.92;
    const gy = moundHeight(gx, gz);
    const h = 0.58 + rnd() * 0.95;
    const rotY = rnd() * Math.PI * 2;
    grassBase.push({ x: gx, y: gy - 0.03, z: gz, h, lean: (rnd() - 0.5) * 0.26, phase: rnd() * Math.PI * 2, rotY });
    dummy.position.set(gx, gy - 0.03, gz);
    dummy.scale.set(1, h, 1);
    dummy.rotation.set(0, rotY, 0);
    dummy.updateMatrix();
    grassInst.setMatrixAt(i, dummy.matrix);
    // Occasional tiny pale wildflower / warm golden grass tip tint
    const pick = rnd();
    if (pick > 0.945) color.set("#fff2ca");
    else if (pick > 0.90) color.set("#f2c2cc");
    else color.set(pick > 0.48 ? "#76a85e" : "#5c8c4c");
    grassInst.setColorAt(i, color);
  }
  grassInst.instanceMatrix.needsUpdate = true;
  if (grassInst.instanceColor) grassInst.instanceColor.needsUpdate = true;
  root.add(grassInst);

  // 7. Distant small stones framing the gentle ridge slope
  const stoneMat = twoTone(new THREE.MeshLambertMaterial({ color: "#767d85" }), 0.75);
  for (const [sx, sz, sr] of [[-1.35, 0.85, 0.20], [-1.05, 0.98, 0.12], [2.15, 0.45, 0.22], [-2.5, -0.5, 0.18]]) {
    const st = new THREE.Mesh(new THREE.DodecahedronGeometry(sr, 0), stoneMat);
    st.position.set(sx, moundHeight(sx, sz) - sr * 0.35, sz);
    st.scale.set(1.3, 0.65, 1.0);
    st.rotation.y = rnd() * Math.PI;
    st.castShadow = true;
    st.receiveShadow = true;
    root.add(st);
  }

  // 8. Small poetic flock of distant gliding birds (wing-flapping V silhouettes)
  const birds: THREE.Group[] = [];
  const birdMat = new THREE.MeshBasicMaterial({ color: "#282236", side: THREE.DoubleSide });
  for (let i = 0; i < 6; i++) {
    const bg = new THREE.Group();
    const wGeo = new THREE.PlaneGeometry(0.42, 0.10);
    const wl = new THREE.Mesh(wGeo, birdMat);
    wl.position.x = -0.20;
    wl.rotation.z = 0.25;
    const wr = new THREE.Mesh(wGeo, birdMat);
    wr.position.x = 0.20;
    wr.rotation.z = -0.25;
    bg.add(wl, wr);
    bg.layers.set(NOINK);
    wl.layers.set(NOINK);
    wr.layers.set(NOINK);
    root.add(bg);
    birds.push(bg);
  }

  // 9. Rising glowing golden pollen motes / evening fireflies
  const FF_COUNT = 54;
  const ffPos = new Float32Array(FF_COUNT * 3);
  const fireflyBase = new Float32Array(FF_COUNT * 3);
  for (let i = 0; i < FF_COUNT; i++) {
    const fx = (rnd() - 0.5) * 9.5;
    const fz = (rnd() - 0.5) * 7.5 - 0.5;
    const fy = moundHeight(fx, fz) + 0.3 + rnd() * 3.8;
    fireflyBase[i * 3] = fx;
    fireflyBase[i * 3 + 1] = fy;
    fireflyBase[i * 3 + 2] = fz;
    ffPos[i * 3] = fx;
    ffPos[i * 3 + 1] = fy;
    ffPos[i * 3 + 2] = fz;
  }
  const ffGeo = new THREE.BufferGeometry();
  ffGeo.setAttribute("position", new THREE.BufferAttribute(ffPos, 3));
  const fireflyMat = new THREE.PointsMaterial({
    map: glowTex(),
    size: 0.22,
    color: new THREE.Color(1.9, 1.55, 0.72), // soft HDR glow!
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const fireflies = new THREE.Points(ffGeo, fireflyMat);
  fireflies.layers.set(NOINK);
  root.add(fireflies);

  // 10. Twinkling 3D stars + faint clean upper-sky constellation
  const STAR_COUNT = 280;
  const stPos = new Float32Array(STAR_COUNT * 3);
  for (let i = 0; i < STAR_COUNT; i++) {
    const theta = (rnd() - 0.5) * Math.PI * 1.1;
    const phi = 0.08 + rnd() * 1.15;
    const r = 210 + rnd() * 30;
    stPos[i * 3] = Math.sin(theta) * Math.cos(phi) * r;
    stPos[i * 3 + 1] = Math.sin(phi) * r + 14;
    stPos[i * 3 + 2] = -Math.cos(theta) * Math.cos(phi) * r;
  }
  // Pin delicate upper-left sky dipper stars so constellation lines connect exact glowing stars!
  const dipper: [number, number, number][] = [
    [-38, 92, -162], [-28, 96, -162], [-18, 90, -162], [-8, 88, -162],
    [-6, 79, -162], [6, 80, -162], [8, 90, -162],
  ];
  dipper.forEach((pt, idx) => {
    stPos[idx * 3] = pt[0];
    stPos[idx * 3 + 1] = pt[1];
    stPos[idx * 3 + 2] = pt[2];
  });
  const stGeo = new THREE.BufferGeometry();
  stGeo.setAttribute("position", new THREE.BufferAttribute(stPos, 3));
  const starMat = new THREE.PointsMaterial({
    map: starTex(),
    size: 3.8,
    color: new THREE.Color(1.35, 1.45, 1.8),
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const stars = new THREE.Points(stGeo, starMat);
  stars.layers.set(NOINK);
  root.add(stars);

  const cPts: number[] = [];
  const edges: [number, number][] = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]];
  for (const [a, b] of edges) {
    cPts.push(...dipper[a], ...dipper[b]);
  }
  const cGeo = new THREE.BufferGeometry();
  cGeo.setAttribute("position", new THREE.Float32BufferAttribute(cPts, 3));
  const constMat = new THREE.LineBasicMaterial({
    color: "#c8dcff",
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    fog: false,
  });
  const constellations = new THREE.LineSegments(cGeo, constMat);
  constellations.layers.set(NOINK);
  root.add(constellations);

  return {
    root,
    moundMat,
    grassInst,
    grassBase,
    treeCrown,
    lanternGlow,
    lanternLight,
    birds,
    fireflies,
    fireflyMat,
    fireflyBase,
    stars,
    starMat,
    constellations,
    constMat,
    mountainMats,
  };
}

const _dummy = new THREE.Object3D();

export function updatePeaceMotion(refs: PeaceRefs, frame: number, mood: "golden" | "dusk" | "starlight") {
  const t = frame / 30;

  // 1. Traveling wind wave over 460 grass blades (30fps fluid motion)
  const windStr = mood === "starlight" ? 0.14 : 0.22;
  for (let i = 0; i < refs.grassBase.length; i++) {
    const g = refs.grassBase[i];
    const sway = Math.sin(t * 2.1 + g.x * 0.45 + g.z * 0.28 + g.phase) * windStr;
    const gust = Math.sin(t * 0.8 + g.x * 0.18) * 0.08;
    _dummy.position.set(g.x, g.y, g.z);
    _dummy.rotation.set(sway * 0.35, g.rotY, g.lean + sway + gust);
    _dummy.scale.set(1, g.h, 1);
    _dummy.updateMatrix();
    refs.grassInst.setMatrixAt(i, _dummy.matrix);
  }
  refs.grassInst.instanceMatrix.needsUpdate = true;

  // 2. Gentle tree canopy breathing sway
  refs.treeCrown.rotation.z = Math.sin(t * 1.15) * 0.032;
  refs.treeCrown.rotation.x = Math.cos(t * 0.78) * 0.018;

  // 3. Lantern warm candle pulse (brighter & cozier as dusk turns to starlight)
  const flicker = 0.92 + 0.08 * Math.sin(t * 6.5) * Math.sin(t * 2.3 + 0.7);
  const glowBoost = mood === "starlight" ? 1.35 : mood === "dusk" ? 1.15 : 0.72;
  refs.lanternGlow.color.setRGB(2.4 * glowBoost * flicker, 1.65 * glowBoost * flicker, 0.72 * glowBoost * flicker);
  refs.lanternLight.intensity = (mood === "starlight" ? 2.4 : mood === "dusk" ? 1.6 : 0.65) * flicker;

  // 4. Distant birds gliding & softly flapping across sunset/twilight sky
  const birdsVisible = mood !== "starlight";
  refs.birds.forEach((b, i) => {
    b.visible = birdsVisible;
    if (!birdsVisible) return;
    const drift = ((t * (1.45 + i * 0.09) + i * 2.4) % 24) - 12;
    b.position.set(drift, 8.2 + i * 0.65 + Math.sin(t * 1.4 + i) * 0.25, -24 - (i % 3) * 4.5);
    const flap = Math.sin(t * 6.8 + i * 1.3) * 0.45;
    (b.children[0] as THREE.Mesh).rotation.z = 0.22 + flap;
    (b.children[1] as THREE.Mesh).rotation.z = -0.22 - flap;
  });

  // 5. Rising glowing pollen motes (golden) -> luminous fireflies (starlight)
  const ffAttr = refs.fireflies.geometry.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < ffAttr.count; i++) {
    const bx = refs.fireflyBase[i * 3];
    const by = refs.fireflyBase[i * 3 + 1];
    const bz = refs.fireflyBase[i * 3 + 2];
    const rise = ((t * 0.24 + i * 0.37) % 3.2);
    ffAttr.setXYZ(
      i,
      bx + Math.sin(t * 0.9 + i * 1.7) * 0.38,
      by + rise * 0.65 + Math.cos(t * 1.3 + i) * 0.14,
      bz + Math.cos(t * 0.7 + i * 1.1) * 0.32,
    );
  }
  ffAttr.needsUpdate = true;
  if (mood === "starlight") {
    refs.fireflyMat.size = 0.28 + 0.04 * Math.sin(t * 3.0);
    refs.fireflyMat.opacity = 0.88;
    refs.fireflyMat.color.setRGB(2.0, 1.75, 0.72);
  } else if (mood === "dusk") {
    refs.fireflyMat.size = 0.20;
    refs.fireflyMat.opacity = 0.68;
    refs.fireflyMat.color.setRGB(1.85, 1.45, 0.78);
  } else {
    refs.fireflyMat.size = 0.16;
    refs.fireflyMat.opacity = 0.56;
    refs.fireflyMat.color.setRGB(2.1, 1.75, 1.15);
  }

  // 6. Stars & delicate constellation glow
  if (mood === "starlight") {
    const u = Math.min(1, Math.max(0, (frame - 263) / 42));
    refs.starMat.opacity = 0.35 + 0.65 * u;
    refs.constMat.opacity = 0.16 * u;
    refs.stars.rotation.y = t * 0.006;
    refs.constellations.rotation.y = t * 0.006;
  } else if (mood === "dusk") {
    const u = Math.min(1, Math.max(0, (frame - 190) / 90));
    refs.starMat.opacity = 0.35 * u;
    refs.constMat.opacity = 0.0;
  } else {
    refs.starMat.opacity = 0.0;
    refs.constMat.opacity = 0.0;
  }
}
