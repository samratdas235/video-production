// Procedural 3D world geometry & tactile props for SampleShort:
// - 20 Fenchurch Street ("Walkie-Talkie" concave flared tower + animated aluminum louvers)
// - Parked Jaguar XJ with articulated drooping wing mirror + red London double-decker bus
// - London brick townhouses, shopfront + doormat, cast-iron frying pan + egg, magnifying glass
// - Flat-vs-concave optical ray diagram bench
// - Las Vegas Vdara crescent hotel + turquoise pool + palm trees + lounge chair
import * as THREE from "three";
import { twoTone } from "../bridge/shade";
import { NOINK } from "../bridge/ink";
import { cobbleHD, stoneHD, brick, facadeHD, roofHD, rep, ctex } from "../bridge/paint";
import { clamp01, smooth } from "./story";

const mats = new Map<string, THREE.Material>();
export const mat = (key: string, make: () => THREE.MeshLambertMaterialParameters) => {
  let m = mats.get(key) as THREE.MeshLambertMaterial | undefined;
  if (!m) { m = twoTone(new THREE.MeshLambertMaterial(make())); mats.set(key, m); }
  return m;
};
export const phong = (key: string, make: () => THREE.MeshPhongMaterialParameters) => {
  let m = mats.get(key) as THREE.MeshPhongMaterial | undefined;
  if (!m) { m = twoTone(new THREE.MeshPhongMaterial(make())); mats.set(key, m); }
  return m;
};

const glassTex = () => ctex("wt_glass", 512, 512, (g) => {
  g.fillStyle = "#5c8fb8"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 16; y++) {
    g.fillStyle = y % 2 ? "rgba(255,255,255,0.08)" : "rgba(20,40,70,0.14)";
    g.fillRect(0, y * 32, 512, 30);
    g.fillStyle = "#2d3e52";
    g.fillRect(0, y * 32 + 30, 512, 2);
  }
  for (let x = 0; x < 16; x++) {
    g.fillStyle = "rgba(35,50,68,0.65)";
    g.fillRect(x * 32, 0, 2, 512);
  }
});

// ---------------- 1. London Town + Walkie-Talkie Tower ----------------
export type LondonRefs = {
  root: THREE.Group;
  louvers: THREE.Mesh[];
  glint: THREE.Mesh;
  hotspot: THREE.Mesh;
  mirrorPivot: THREE.Group;
  mirrorMelt: THREE.Mesh;
  panGroup: THREE.Group;
  magGroup: THREE.Group;
  magBeam: THREE.Mesh;
  magSpot: THREE.Mesh;
};

export function buildLondonScene(parent: THREE.Object3D): LondonRefs {
  const root = new THREE.Group();
  parent.add(root);

  // Ground: asphalt road + cobblestone sidewalk + rear city ground
  const road = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), mat("asphalt", () => ({ color: "#4a4d54" })));
  road.rotation.x = -Math.PI / 2; road.receiveShadow = true;
  root.add(road);

  const walk = new THREE.Mesh(new THREE.BoxGeometry(60, 0.16, 16), mat("walk", () => ({ map: rep(stoneHD(), 10, 3), color: "#d6cfc2" })));
  walk.position.set(0, 0.08, 3.0); walk.receiveShadow = true; walk.castShadow = true;
  root.add(walk);

  const farWalk = new THREE.Mesh(new THREE.BoxGeometry(60, 0.16, 18), mat("cobble", () => ({ map: rep(cobbleHD(), 12, 4), color: "#cfc6b4" })));
  farWalk.position.set(0, 0.08, -16); farWalk.receiveShadow = true;
  root.add(farWalk);

  // Walkie-Talkie skyscraper at [0, 0, -25] (36 m tall, flared top, concave south glass facing +z)
  const tower = new THREE.Group();
  tower.position.set(0, 0, -25);
  root.add(tower);

  const segY = 18, segX = 16, H = 36;
  const gGlass = new THREE.PlaneGeometry(1, 1, segX, segY);
  const pos = gGlass.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) + 0.5; // 0..1 across width
    const v = pos.getY(i) + 0.5; // 0..1 up height
    const halfW = 5.4 + 2.8 * (v ** 1.3); // flares wider at top
    const x = (u - 0.5) * 2 * halfW;
    const y = v * H;
    // Concave hollow in both X and Y so it forms a true parabolic reflector facing +z!
    const cx = (u - 0.5) * 2;
    const zConcave = -2.2 * (1 - cx * cx) * Math.sin(v * Math.PI * 0.85) + 0.8 * (v ** 1.6);
    pos.setXYZ(i, x, y, zConcave);
  }
  gGlass.computeVertexNormals();
  const glassMat = phong("wt_glass_mat", () => ({ map: rep(glassTex(), 2, 4), color: "#8cb8dc", specular: "#ffe2a8", shininess: 65 }));
  const facade = new THREE.Mesh(gGlass, glassMat);
  facade.castShadow = true; facade.receiveShadow = true;
  tower.add(facade);

  // Flared side & back core of Walkie-Talkie
  const coreGeo = new THREE.BoxGeometry(1, 1, 1, 1, 12, 1);
  const cPos = coreGeo.attributes.position;
  for (let i = 0; i < cPos.count; i++) {
    const y01 = cPos.getY(i) + 0.5;
    const halfW = 5.3 + 2.75 * (y01 ** 1.3);
    cPos.setX(i, cPos.getX(i) * 2 * halfW);
    cPos.setY(i, y01 * H);
    cPos.setZ(i, (cPos.getZ(i) - 0.5) * 9.0 - 2.35 + 0.8 * (y01 ** 1.6));
  }
  coreGeo.computeVertexNormals();
  const core = new THREE.Mesh(coreGeo, mat("wt_steel", () => ({ color: "#687382" })));
  core.castShadow = true; core.receiveShadow = true;
  tower.add(core);

  // Rooftop sky-garden cap
  const crown = new THREE.Mesh(new THREE.BoxGeometry(16.2, 1.4, 9.2), mat("wt_crown", () => ({ color: "#4e5968" })));
  crown.position.set(0, H + 0.5, -4.0); crown.castShadow = true;
  tower.add(crown);

  // HDR sunlight glint patch on the concave glass (soft radial bloom sprite in front of glass)
  const glintTex = ctex("wt_glint", 256, 256, (g) => {
    const gr = g.createRadialGradient(128, 128, 8, 128, 128, 124);
    gr.addColorStop(0, "rgba(255,248,215,1)");
    gr.addColorStop(0.45, "rgba(255,220,145,0.55)");
    gr.addColorStop(1, "rgba(255,200,110,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  });
  const glint = new THREE.Mesh(
    new THREE.PlaneGeometry(9.5, 15.0),
    new THREE.MeshBasicMaterial({ map: glintTex, color: new THREE.Color(2.2, 1.8, 1.1), transparent: true, opacity: 0.9, depthWrite: false })
  );
  glint.position.set(0, 20, 0.45);
  glint.layers.set(NOINK);
  tower.add(glint);

  // Animated aluminum sunshade louvers (14 horizontal blades across south face)
  const louvers: THREE.Mesh[] = [];
  const lMat = mat("louver", () => ({ color: "#cfd6de" }));
  for (let i = 0; i < 14; i++) {
    const v = (i + 1) / 15;
    const halfW = 5.4 + 2.8 * (v ** 1.3);
    const y = v * H;
    const luv = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2.02, 0.28, 0.55), lMat);
    luv.position.set(0, y, 0.35 + 0.8 * (v ** 1.6));
    luv.castShadow = true;
    luv.visible = false;
    tower.add(luv);
    louvers.push(luv);
  }

  // Surrounding London brick/stone townhouses (left, right, leaving clear sightline to Walkie-Talkie & bus)
  const houses: [number, number, number, number, number, string, string][] = [
    [-16, -18, 9.5, 13, 8, "#b0664d", "#554b46"],
    [-26, -14, 9.0, 11, 8, "#d4c3a3", "#494d57"],
    [16, -18, 10.0, 14, 8, "#c99b6a", "#554b46"],
    [27, -14, 9.5, 11.5, 8, "#a85d4b", "#494d57"],
    [-19, -3, 8.5, 9.5, 7, "#c9b898", "#504642"],
    [20, -3, 8.5, 9.2, 7, "#a65946", "#464b54"],
  ];
  houses.forEach(([x, z, w, h, d, col, rcol], idx) => {
    const bMat = mat(`h_${idx}`, () => ({ map: idx % 2 ? rep(brick(), 2, 2) : rep(facadeHD(`hf_${idx}`, w, h, { wall: col, shutter: rcol, door: true }), 1, 1), color: col }));
    const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bMat);
    box.position.set(x, h / 2, z); box.castShadow = true; box.receiveShadow = true;
    root.add(box);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 1.2, d + 0.4), mat(`rf_${idx}`, () => ({ map: rep(roofHD(rcol), 2, 1), color: rcol })));
    roof.position.set(x, h + 0.5, z); roof.castShadow = true;
    root.add(roof);
  });

  // Shopfront & Doormat at [4.6, 0.16, 6.2] (Beat 3 smoking doormat)
  const shop = new THREE.Mesh(new THREE.BoxGeometry(5.6, 4.4, 3.6), mat("shop_wall", () => ({ color: "#c29268" })));
  shop.position.set(4.6, 2.36, 3.8); shop.castShadow = true; shop.receiveShadow = true;
  root.add(shop);
  const awning = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.25, 1.5), mat("awning", () => ({ color: "#b53c3c" })));
  awning.position.set(4.6, 3.1, 6.0); awning.rotation.x = 0.25; awning.castShadow = true;
  root.add(awning);
  const doormat = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 0.95), mat("doormat", () => ({ color: "#5c402c" })));
  doormat.position.set(4.6, 0.20, 6.2); doormat.receiveShadow = true;
  root.add(doormat);

  // Glowing sidewalk solar hotspot (moves between doormat / egg / car)
  const hotspot = new THREE.Mesh(
    new THREE.CircleGeometry(1.15, 24),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.35, 0.35), transparent: true, opacity: 0.72, depthWrite: false })
  );
  hotspot.rotation.x = -Math.PI / 2;
  hotspot.position.set(4.6, 0.18, 6.2);
  hotspot.layers.set(NOINK);
  root.add(hotspot);

  // London Red Double-Decker Bus scale reference on road at [-6.0, 0, 14.5] (clear of Shot 3 & Shot 9 camera rays)
  const bus = new THREE.Group();
  bus.position.set(-6.0, 0, 14.5);
  bus.rotation.y = -0.08;
  root.add(bus);
  const busBody = new THREE.Mesh(new THREE.BoxGeometry(7.8, 3.8, 2.3), mat("bus_red", () => ({ color: "#bf2c32" })));
  busBody.position.set(0, 2.3, 0); busBody.castShadow = true; busBody.receiveShadow = true;
  bus.add(busBody);
  const busWin = new THREE.Mesh(new THREE.BoxGeometry(7.86, 0.95, 2.34), mat("bus_win", () => ({ color: "#32495e" })));
  busWin.position.set(0, 3.3, 0);
  bus.add(busWin);
  for (const wx of [-2.4, 2.4]) for (const wz of [-1.1, 1.1]) {
    const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.25, 16), mat("tire", () => ({ color: "#222428" })));
    wh.rotation.x = Math.PI / 2; wh.position.set(wx, 0.48, wz); wh.castShadow = true;
    bus.add(wh);
  }

  // Parked Jaguar XJ at [-2.2, 0, 8.2] (facing -x, right side facing +z camera & sun!)
  const car = new THREE.Group();
  car.position.set(-2.2, 0, 8.2);
  car.rotation.y = 0.12;
  root.add(car);
  const jagGreen = phong("jag_green", () => ({ color: "#1c4a38", specular: "#b8d6c8", shininess: 55 }));
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.72, 1.75), jagGreen);
  chassis.position.set(0, 0.62, 0); chassis.castShadow = true; chassis.receiveShadow = true;
  car.add(chassis);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.56, 1.5), jagGreen);
  cabin.position.set(0.15, 1.22, 0); cabin.castShadow = true;
  car.add(cabin);
  const wind = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.42, 1.54), mat("car_win", () => ({ color: "#2a3c4d" })));
  wind.position.set(0.15, 1.22, 0);
  car.add(wind);
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.32, 0.9), mat("chrome", () => ({ color: "#cfd6dc" })));
  grille.position.set(-2.12, 0.62, 0);
  car.add(grille);
  for (const wx of [-1.3, 1.3]) for (const wz of [-0.82, 0.82]) {
    const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.22, 16), mat("tire", () => ({ color: "#222428" })));
    wh.rotation.x = Math.PI / 2; wh.position.set(wx, 0.34, wz); wh.castShadow = true;
    car.add(wh);
  }
  // Articulated Jaguar wing mirror facing camera (+z)
  const mirrorPivot = new THREE.Group();
  mirrorPivot.position.set(-0.55, 0.96, 0.90);
  car.add(mirrorPivot);
  const mirrorArm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.22), jagGreen);
  mirrorArm.position.set(0, 0, 0.1);
  mirrorPivot.add(mirrorArm);
  const mirrorCap = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.18), jagGreen);
  mirrorCap.position.set(0, 0.02, 0.22); mirrorCap.castShadow = true;
  mirrorPivot.add(mirrorCap);
  const mirrorMelt = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), mat("melt_goo", () => ({ color: "#153628" })));
  mirrorMelt.scale.set(0.9, 1.7, 0.8);
  mirrorMelt.position.set(0, -0.1, 0.22);
  mirrorMelt.visible = false;
  mirrorPivot.add(mirrorMelt);

  // Sidewalk Frying Pan + Fried Egg at [1.5, 0.17, 8.8]
  const panGroup = new THREE.Group();
  panGroup.position.set(1.5, 0.17, 8.8);
  root.add(panGroup);
  const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.30, 0.08, 18), mat("pan", () => ({ color: "#282b30" })));
  pan.position.y = 0.04; pan.castShadow = true;
  panGroup.add(pan);
  const panHandle = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.05, 0.08), mat("pan", () => ({ color: "#282b30" })));
  panHandle.position.set(0.50, 0.06, 0);
  panGroup.add(panHandle);
  const eggWhite = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.21, 0.025, 16), mat("egg_w", () => ({ color: "#f9f6ee" })));
  eggWhite.position.set(0, 0.09, 0);
  panGroup.add(eggWhite);
  const eggYolk = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), mat("egg_y", () => ({ color: "#f5a623" })));
  eggYolk.scale.set(1, 0.55, 1); eggYolk.position.set(0.02, 0.11, 0.01);
  panGroup.add(eggYolk);

  // Kid's Magnifying Glass + Converging Sunbeam at [9.5, 0, 9.4]
  const magGroup = new THREE.Group();
  magGroup.position.set(9.5, 0, 9.4);
  root.add(magGroup);
  const lensHolder = new THREE.Group();
  lensHolder.position.set(-0.25, 0.82, 0.25);
  lensHolder.rotation.set(-0.45, 0.2, 0.12);
  magGroup.add(lensHolder);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.04, 10, 24), mat("brass", () => ({ color: "#c9963b" })));
  rim.rotation.x = Math.PI / 2; rim.castShadow = true;
  lensHolder.add(rim);
  const lensGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.30, 0.30, 0.03, 24),
    new THREE.MeshBasicMaterial({ color: "#cdeeff", transparent: true, opacity: 0.45 })
  );
  lensGlass.layers.set(NOINK);
  lensHolder.add(lensGlass);
  const magHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.45, 10), mat("wood_h", () => ({ color: "#6b4228" })));
  magHandle.rotation.z = Math.PI / 2; magHandle.position.set(0.54, 0, 0);
  lensHolder.add(magHandle);

  // Cone beam from lens down to sidewalk focal point
  const magBeam = new THREE.Mesh(
    new THREE.ConeGeometry(0.28, 0.68, 16, 1, true),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.0, 1.4, 0.4), transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false })
  );
  magBeam.rotation.x = Math.PI;
  magBeam.position.set(-0.25, 0.48, 0.25);
  magBeam.layers.set(NOINK);
  magGroup.add(magBeam);

  const magSpot = new THREE.Mesh(
    new THREE.CircleGeometry(0.14, 16),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(3.0, 1.1, 0.25), depthWrite: false })
  );
  magSpot.rotation.x = -Math.PI / 2;
  magSpot.position.set(-0.25, 0.175, 0.25);
  magSpot.layers.set(NOINK);
  magGroup.add(magSpot);

  return { root, louvers, glint, hotspot, mirrorPivot, mirrorMelt, panGroup, magGroup, magBeam, magSpot };
}

// ---------------- 2. Flat vs Concave Ray Diagram Scene ----------------
export type DiagramRefs = {
  root: THREE.Group;
  panels: THREE.Mesh[];
  reflectedRays: THREE.Mesh[];
  focalDot: THREE.Mesh;
};

export function buildDiagramScene(parent: THREE.Object3D): DiagramRefs {
  const root = new THREE.Group();
  root.visible = false;
  parent.add(root);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), mat("diag_floor", () => ({ color: "#cfd8e3" })));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  root.add(floor);

  const panels: THREE.Mesh[] = [];
  const pMat = phong("diag_glass", () => ({ color: "#70a8d8", specular: "#ffffff", shininess: 80 }));
  for (let i = 0; i < 7; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.62, 2.8, 0.18), pMat);
    m.position.set((i - 3) * 0.64, 1.45, -1.8);
    m.castShadow = true; m.receiveShadow = true;
    root.add(m);
    panels.push(m);
  }

  // Incoming parallel rays (from +z/+y) & reflected rays (bouncing back or converging at [0, 1.2, 2.2])
  const rayMatIn = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.8, 0.5) });
  const rayMatOut = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.8, 0.9, 0.25) });
  const reflectedRays: THREE.Mesh[] = [];

  for (const ix of [-1.9, -0.95, 0, 0.95, 1.9]) {
    const inRay = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 4.5, 8), rayMatIn);
    inRay.rotation.x = Math.PI / 2;
    inRay.position.set(ix, 1.6, 0.5);
    inRay.layers.set(NOINK);
    root.add(inRay);

    const outRay = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 4.2, 8), rayMatOut);
    outRay.layers.set(NOINK);
    root.add(outRay);
    reflectedRays.push(outRay);
  }

  const focalDot = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 16, 12),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 0.85, 0.2) })
  );
  focalDot.position.set(0, 1.4, 2.2);
  focalDot.layers.set(NOINK);
  root.add(focalDot);

  return { root, panels, reflectedRays, focalDot };
}

export function updateDiagram(d: DiagramRefs, bend: number) {
  const b = smooth(bend);
  const xs = [-1.9, -0.95, 0, 0.95, 1.9];
  // Curve the 7 mirror panels into a parabola
  d.panels.forEach((p, i) => {
    const u = (i - 3) / 3; // -1..1
    p.position.z = -1.8 + b * 0.75 * u * u;
    p.rotation.y = -b * 0.42 * u;
  });
  // Aim reflected rays: parallel when b=0, converging onto focalDot [0, 1.4, 2.2] when b=1
  const fz = 2.2;
  d.reflectedRays.forEach((r, i) => {
    const sx = xs[i], sz = -1.7 + b * 0.45 * (sx / 1.9) ** 2;
    const tx = sx * (1 - b);
    const tz = fz;
    const start = new THREE.Vector3(sx, 1.4, sz);
    const end = new THREE.Vector3(tx, 1.4, tz);
    const mid = start.clone().add(end).multiplyScalar(0.5);
    const dir = end.clone().sub(start);
    const len = dir.length();
    r.position.copy(mid);
    r.scale.set(1, len / 4.2, 1);
    r.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  });
  const s = 0.2 + 1.2 * b;
  d.focalDot.scale.setScalar(s);
  d.focalDot.visible = b > 0.15;
}

// ---------------- 3. Las Vegas Vdara Crescent Hotel + Pool ----------------
export type VegasRefs = { root: THREE.Group; cup: THREE.Mesh };

export function buildVegasScene(parent: THREE.Object3D): VegasRefs {
  const root = new THREE.Group();
  root.visible = false;
  parent.add(root);

  const deck = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), mat("vegas_deck", () => ({ color: "#e0c59f" })));
  deck.rotation.x = -Math.PI / 2; deck.receiveShadow = true;
  root.add(deck);

  // Turquoise swimming pool
  const pool = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.08, 6.2), mat("pool", () => ({ color: "#22b2c8" })));
  pool.position.set(2.4, 0.05, 8.8); pool.receiveShadow = true;
  root.add(pool);
  const poolRim = new THREE.Mesh(new THREE.BoxGeometry(11.1, 0.14, 6.8), mat("pool_rim", () => ({ color: "#efe2cc" })));
  poolRim.position.set(2.4, 0.01, 8.8); poolRim.receiveShadow = true;
  root.add(poolRim);

  // Crescent glass Vdara Hotel at [0, 0, -24]
  const crescent = new THREE.Group();
  crescent.position.set(0, 0, -24);
  root.add(crescent);
  const vMat = phong("vdara_glass", () => ({ map: rep(glassTex(), 3, 5), color: "#9fc4e6", specular: "#ffd199", shininess: 75 }));
  const segs = 12;
  for (let i = 0; i < segs; i++) {
    const u = (i / (segs - 1)) * 2 - 1;
    const ang = u * 0.55;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(2.6, 38, 4.5), vMat);
    slab.position.set(Math.sin(ang) * 18, 19, -Math.cos(ang) * 6 + 6);
    slab.rotation.y = -ang;
    slab.castShadow = true; slab.receiveShadow = true;
    crescent.add(slab);
  }

  // Palm trees around pool
  for (const [px, pz] of [[-5.5, 4.5], [7.8, 5.0], [-6.8, -4.0], [8.5, -5.5]]) {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 6.5, 8), mat("palm_t", () => ({ color: "#8c6244" })));
    trunk.position.set(px, 3.25, pz); trunk.rotation.z = px < 0 ? -0.08 : 0.08; trunk.castShadow = true;
    root.add(trunk);
    for (let k = 0; k < 5; k++) {
      const frond = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 0.55), mat("palm_f", () => ({ color: "#4e9444" })));
      frond.position.set(px + Math.cos(k * 1.25) * 0.9, 6.5, pz + Math.sin(k * 1.25) * 0.9);
      frond.rotation.y = -k * 1.25; frond.rotation.z = -0.35; frond.castShadow = true;
      root.add(frond);
    }
  }

  // Poolside lounge chair + table + melting plastic cup at [-1.5, 0, 9.5]
  const chair = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.25, 1.85), mat("lounger", () => ({ color: "#f2ece0" })));
  chair.position.set(-1.7, 0.28, 9.6); chair.rotation.y = 0.2; chair.castShadow = true;
  root.add(chair);
  const table = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.42, 12), mat("ptable", () => ({ color: "#dfd4c0" })));
  table.position.set(-0.85, 0.21, 9.85); table.castShadow = true;
  root.add(table);
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.18, 12), mat("cup", () => ({ color: "#e64a3a" })));
  cup.position.set(-0.85, 0.51, 9.85); cup.castShadow = true;
  root.add(cup);

  return { root, cup };
}
