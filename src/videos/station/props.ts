// Procedural 3D world geometry & tactile story props for StationShort ("Between Two Stations").
import * as THREE from "three";
import { twoTone } from "../bridge/shade";
import { cobbleHD, stoneHD, planksHD, beamHD, facadeHD, roofHD, rep, ctex } from "../bridge/paint";
import { clamp01, easeOut3, smooth } from "./story";

const mats = new Map<string, THREE.Material>();
export const mat = (key: string, make: () => THREE.MeshLambertMaterialParameters) => {
  let m = mats.get(key) as THREE.MeshLambertMaterial | undefined;
  if (!m) {
    m = twoTone(new THREE.MeshLambertMaterial(make()));
    mats.set(key, m);
  }
  return m;
};
export const phong = (key: string, make: () => THREE.MeshPhongMaterialParameters) => {
  let m = mats.get(key) as THREE.MeshPhongMaterial | undefined;
  if (!m) {
    m = twoTone(new THREE.MeshPhongMaterial(make()));
    mats.set(key, m);
  }
  return m;
};

const wickerTex = () => ctex("st_wicker", 256, 256, (g) => {
  g.fillStyle = "#c98b44";
  g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) {
    for (let x = 0; x < 256; x += 32) {
      const shift = ((y / 16) % 2) * 16;
      g.fillStyle = "#dfaa62";
      g.fillRect((x + shift) % 256, y + 2, 24, 10);
      g.strokeStyle = "#7a4e1d";
      g.lineWidth = 2;
      g.strokeRect((x + shift) % 256, y + 2, 24, 10);
    }
  }
});

const awningTex = () => ctex("st_awning", 256, 128, (g) => {
  for (let i = 0; i < 8; i++) {
    g.fillStyle = i % 2 === 0 ? "#c44536" : "#f6ebd8";
    g.fillRect(i * 32, 0, 32, 128);
  }
  g.fillStyle = "rgba(36,23,38,0.16)";
  g.fillRect(0, 110, 256, 18);
});

const signTex = () => ctex("st_sign", 512, 160, (g) => {
  g.fillStyle = "#f2e8d2";
  g.fillRect(0, 0, 512, 160);
  g.strokeStyle = "#2b3b4e";
  g.lineWidth = 14;
  g.strokeRect(10, 10, 492, 140);
  g.fillStyle = "#232a36";
  g.font = "bold 60px Georgia, serif";
  g.textAlign = "center";
  g.fillText("DEOLI", 256, 98);
  g.font = "bold 22px sans-serif";
  g.fillStyle = "#7d3c2e";
  g.fillText("PLATFORM  1", 256, 134);
});

const unfamiliarSignTex = () => ctex("st_sign_unfam", 512, 160, (g) => {
  g.fillStyle = "#e6ddca";
  g.fillRect(0, 0, 512, 160);
  g.strokeStyle = "#263142";
  g.lineWidth = 14;
  g.strokeRect(10, 10, 492, 140);
  g.fillStyle = "#242834";
  g.font = "bold 52px Georgia, serif";
  g.textAlign = "center";
  g.fillText("JUNCTION", 256, 100);
});

const clockFaceTex = () => ctex("st_clock", 256, 256, (g) => {
  g.fillStyle = "#fbf5e4";
  g.beginPath();
  g.arc(128, 128, 120, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = "#241726";
  g.lineWidth = 12;
  g.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    g.beginPath();
    g.moveTo(128 + Math.cos(a) * 90, 128 + Math.sin(a) * 90);
    g.lineTo(128 + Math.cos(a) * 106, 128 + Math.sin(a) * 106);
    g.lineWidth = i % 3 === 0 ? 7 : 4;
    g.stroke();
  }
});

export type StationRefs = {
  root: THREE.Group;
  trainGroup: THREE.Group;
  wheels: THREE.Mesh[];
  carriageWins: THREE.MeshStandardMaterial;
  headlampMat: THREE.MeshBasicMaterial;
  tailLampMat: THREE.MeshBasicMaterial;
  lampGlobes: THREE.MeshBasicMaterial[];
  stallGroup: THREE.Group;
  heroBasket: THREE.Group;
  loneOrange: THREE.Group;
  clockMinHand: THREE.Group;
  clockHrHand: THREE.Group;
  winGlowMat: THREE.MeshBasicMaterial;
};

function buildVintageTrain(): {
  group: THREE.Group;
  wheels: THREE.Mesh[];
  carriageWins: THREE.MeshStandardMaterial;
  headlampMat: THREE.MeshBasicMaterial;
  tailLampMat: THREE.MeshBasicMaterial;
} {
  const group = new THREE.Group();
  const wheels: THREE.Mesh[] = [];
  const carriageWins = new THREE.MeshStandardMaterial({
    color: "#ffe7a8",
    emissive: new THREE.Color("#ffbe5e"),
    emissiveIntensity: 1.5,
  });
  const headlampMat = new THREE.MeshBasicMaterial({ color: "#fff1c2" });
  const tailLampMat = new THREE.MeshBasicMaterial({ color: "#ff332b" });

  // Heritage steam locomotive facing +x (length ~8.6m, front bumper at x = 0, tender at x = -8.6)
  const loco = new THREE.Group();
  group.add(loco);

  const darkMetal = mat("tr_dark", () => ({ color: "#282c34" }));
  const brass = phong("tr_brass", () => ({ color: "#e5b84b", specular: "#fff2c2", shininess: 70 }));
  const maroon = mat("tr_maroon", () => ({ color: "#8c2c2c" }));
  const cream = mat("tr_cream", () => ({ color: "#efe4cc" }));
  const tealRoof = mat("tr_roof", () => ({ color: "#3d474d" }));

  // Chassis
  const frame = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.36, 1.95), darkMetal);
  frame.position.set(-3.6, 0.68, 0);
  frame.castShadow = true;
  loco.add(frame);

  // Boiler barrel
  const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 4.2, 18), darkMetal);
  boiler.rotation.z = Math.PI / 2;
  boiler.position.set(-2.3, 1.62, 0);
  boiler.castShadow = true;
  loco.add(boiler);

  // Maroon boiler band + brass ring + dome
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.80, 0.80, 1.4, 18), maroon);
  band.rotation.z = Math.PI / 2;
  band.position.set(-2.5, 1.62, 0);
  loco.add(band);

  const brassRing = new THREE.Mesh(new THREE.CylinderGeometry(0.81, 0.81, 0.14, 18), brass);
  brassRing.rotation.z = Math.PI / 2;
  brassRing.position.set(-0.35, 1.62, 0);
  loco.add(brassRing);

  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), brass);
  dome.position.set(-2.2, 2.38, 0);
  loco.add(dome);

  const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.9, 12), darkMetal);
  stack.position.set(-0.75, 2.65, 0);
  stack.castShadow = true;
  loco.add(stack);

  // Warm headlamp
  const lampCone = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.28, 12), brass);
  lampCone.rotation.z = Math.PI / 2;
  lampCone.position.set(-0.08, 1.82, 0);
  loco.add(lampCone);
  const lampLens = new THREE.Mesh(new THREE.CircleGeometry(0.2, 12), headlampMat);
  lampLens.rotation.y = Math.PI / 2;
  lampLens.position.set(0.07, 1.82, 0);
  loco.add(lampLens);

  // Cab
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.15, 2.1), maroon);
  cab.position.set(-5.35, 1.9, 0);
  cab.castShadow = true;
  loco.add(cab);
  const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.16, 2.25), tealRoof);
  cabRoof.position.set(-5.35, 3.04, 0);
  cabRoof.castShadow = true;
  loco.add(cabRoof);

  // Locomotive wheels
  const wheelGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.14, 16);
  for (const wx of [-1.2, -2.5, -3.8, -5.4]) {
    for (const wz of [-0.94, 0.94]) {
      const w = new THREE.Mesh(wheelGeo, maroon);
      w.rotation.x = Math.PI / 2;
      w.position.set(wx, 0.45, wz);
      loco.add(w);
      wheels.push(w);
    }
  }

  // 4 Classic cream-and-maroon passenger coaches behind locomotive
  const coachW = 9.2;
  for (let c = 0; c < 4; c++) {
    const cx = -11.4 - c * (coachW + 0.55);
    const coach = new THREE.Group();
    coach.position.set(cx, 0, 0);
    group.add(coach);

    const lower = new THREE.Mesh(new THREE.BoxGeometry(coachW, 1.25, 2.15), maroon);
    lower.position.set(0, 1.15, 0);
    lower.castShadow = true;
    lower.receiveShadow = true;
    coach.add(lower);

    const upper = new THREE.Mesh(new THREE.BoxGeometry(coachW, 1.15, 2.13), cream);
    upper.position.set(0, 2.35, 0);
    upper.castShadow = true;
    coach.add(upper);

    const roof = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, coachW + 0.2, 12, 1, false, 0, Math.PI), tealRoof);
    roof.rotation.z = Math.PI / 2;
    roof.rotation.x = -Math.PI / 2;
    roof.scale.set(1, 1, 0.36);
    roof.position.set(0, 2.92, 0);
    roof.castShadow = true;
    coach.add(roof);

    // 6 windows per side
    for (let wi = 0; wi < 6; wi++) {
      const wx = -3.4 + wi * 1.36;
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.68, 2.18), carriageWins);
      win.position.set(wx, 2.35, 0);
      coach.add(win);
    }

    // Bogie wheels
    for (const bx of [-3.1, -2.1, 2.1, 3.1]) {
      for (const bz of [-0.94, 0.94]) {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.14, 14), darkMetal);
        w.rotation.x = Math.PI / 2;
        w.position.set(bx, 0.36, bz);
        coach.add(w);
        wheels.push(w);
      }
    }

    // Tail guard lantern on rear coach
    if (c === 3) {
      const tail = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), tailLampMat);
      tail.position.set(-coachW / 2 - 0.12, 1.55, 0);
      coach.add(tail);
    }
  }

  return { group, wheels, carriageWins, headlampMat, tailLampMat };
}

function buildHeroFruitBasket(): THREE.Group {
  const g = new THREE.Group();
  const wickerMat = mat("st_wicker_mat", () => ({ map: rep(wickerTex(), 2, 1), color: "#d69c52" }));
  const basketRimMat = mat("st_wicker_rim", () => ({ color: "#e3b26d" }));

  // Tapered woven basket cup
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.25, 0.34, 18), wickerMat);
  body.position.y = 0.17;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.035, 8, 22), basketRimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.34;
  g.add(rim);

  // Glossy cartoon fruits mounded inside
  const orangeMat = phong("fr_orange", () => ({ color: "#f58a24", specular: "#fff0cc", shininess: 55 }));
  const appleMat = phong("fr_apple", () => ({ color: "#d6322f", specular: "#ffd9d4", shininess: 65 }));
  const mangoMat = phong("fr_mango", () => ({ color: "#f5be36", specular: "#fff6cc", shininess: 55 }));
  const leafMat = mat("fr_leaf", () => ({ color: "#3d8c40" }));

  const fruits: [number, number, number, number, THREE.Material, [number, number, number]?][] = [
    [0.0, 0.41, 0.0, 0.105, mangoMat, [1.25, 0.92, 0.95]],
    [-0.14, 0.38, 0.10, 0.085, appleMat],
    [0.14, 0.37, 0.09, 0.090, orangeMat],
    [-0.08, 0.39, -0.12, 0.088, orangeMat],
    [0.11, 0.39, -0.11, 0.084, appleMat],
    [0.02, 0.48, 0.06, 0.082, appleMat],
    [-0.09, 0.46, -0.02, 0.085, mangoMat, [1.2, 0.9, 0.9]],
    [0.13, 0.45, -0.02, 0.080, orangeMat],
  ];
  for (const [fx, fy, fz, r, fm, sc] of fruits) {
    const f = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), fm);
    f.position.set(fx, fy, fz);
    if (sc) f.scale.set(...sc);
    f.castShadow = true;
    g.add(f);
  }
  const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), leafMat);
  leaf.scale.set(1.6, 0.25, 0.8);
  leaf.position.set(0.04, 0.56, 0.07);
  leaf.rotation.z = 0.4;
  g.add(leaf);

  return g;
}

export function buildStationScene(parent: THREE.Object3D): StationRefs {
  const root = new THREE.Group();
  parent.add(root);

  // Rolling lush hillside earth + gravel track bed
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), mat("st_earth", () => ({ color: "#688c4b" })));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  root.add(ground);

  const ballast = new THREE.Mesh(new THREE.BoxGeometry(100, 0.10, 9.5), mat("st_ballast", () => ({ map: rep(cobbleHD(), 24, 3), color: "#8a837a" })));
  ballast.position.set(0, 0.04, 4.2);
  ballast.receiveShadow = true;
  root.add(ballast);

  // Distant rolling hillside ridges (z = -24..-55 and z = +24..+50)
  const hillMat = mat("st_hill", () => ({ color: "#587d44" }));
  const farHillMat = mat("st_far_hill", () => ({ color: "#4d7050" }));
  for (const [hx, hy, hz, rx, ry] of [
    [-22, 4.5, -26, 22, 9], [6, 5.5, -30, 26, 11], [28, 4.2, -24, 20, 8],
    [-14, 7.2, -46, 36, 15], [18, 6.8, -48, 34, 14],
  ] as const) {
    const h = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), hz < -35 ? farHillMat : hillMat);
    h.scale.set(rx, ry, 11);
    h.position.set(hx, hy - ry * 0.45, hz);
    root.add(h);
  }

  // Twin railway tracks (Track 1 at z = 1.85, Track 2 at z = 6.2)
  const railMat = phong("st_rail", () => ({ color: "#68707a", specular: "#e5ecf5", shininess: 65 }));
  const tieMat = mat("st_tie", () => ({ map: rep(beamHD(), 1, 1), color: "#755238" }));
  for (const tz of [1.85, 6.2]) {
    for (const rz of [-0.72, 0.72]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(90, 0.09, 0.08), railMat);
      rail.position.set(0, 0.14, tz + rz);
      rail.castShadow = true;
      root.add(rail);
    }
    for (let tx = -36; tx <= 36; tx += 0.95) {
      const tie = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 2.0), tieMat);
      tie.position.set(tx, 0.07, tz);
      tie.receiveShadow = true;
      root.add(tie);
    }
  }

  // Raised stone & cobble station platform (y = 0..0.38, z = -6.5..-0.35)
  const platFloor = new THREE.Mesh(
    new THREE.BoxGeometry(48, 0.38, 6.2),
    mat("st_plat", () => ({ map: rep(cobbleHD(), 16, 3), color: "#d6cdbe" }))
  );
  platFloor.position.set(0, 0.19, -3.45);
  platFloor.receiveShadow = true;
  platFloor.castShadow = true;
  root.add(platFloor);

  // Tactile yellow/stone platform coping edge strip
  const coping = new THREE.Mesh(
    new THREE.BoxGeometry(48, 0.06, 0.42),
    mat("st_coping", () => ({ map: rep(stoneHD(), 24, 1), color: "#dfd3b4" }))
  );
  coping.position.set(0, 0.39, -0.52);
  coping.receiveShadow = true;
  root.add(coping);

  // Heritage stone railway station house at z = -6.2
  const winGlowMat = new THREE.MeshBasicMaterial({ color: "#ffd896" });
  const house = new THREE.Group();
  house.position.set(-1.5, 0.38, -6.2);
  root.add(house);

  const wall = new THREE.Mesh(
    new THREE.BoxGeometry(13.5, 3.9, 4.2),
    mat("st_wall", () => ({ map: facadeHD("st_station", 13.5, 3.9, { wall: "#efe5cf", shutter: "#3d5e50", door: true }), color: "#efe5cf" }))
  );
  wall.position.y = 1.95;
  wall.castShadow = true;
  wall.receiveShadow = true;
  house.add(wall);

  const houseRoof = new THREE.Mesh(
    new THREE.ConeGeometry(8.8, 2.3, 4),
    mat("st_tile_roof", () => ({ map: rep(roofHD("#b85842"), 6, 3), color: "#c25b44" }))
  );
  houseRoof.rotation.y = Math.PI / 4;
  houseRoof.scale.set(1.22, 1, 0.56);
  houseRoof.position.y = 5.0;
  houseRoof.castShadow = true;
  house.add(houseRoof);

  // Station waiting-room arched windows on facade facing +z
  for (const wx of [-4.2, -1.4, 1.4, 4.2]) {
    const wFrame = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.55, 0.14), mat("st_trim", () => ({ color: "#4d3529" })));
    wFrame.position.set(wx, 1.9, 2.12);
    house.add(wFrame);
    const wPane = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.32, 0.16), winGlowMat);
    wPane.position.set(wx, 1.9, 2.14);
    house.add(wPane);
  }

  // Cantilevered Platform Canopy + Wrought-iron Green Pillars (x = -7.5..+7.5)
  const canopyRoof = new THREE.Mesh(
    new THREE.BoxGeometry(15.2, 0.14, 3.4),
    mat("st_canopy", () => ({ color: "#3d5e50" }))
  );
  canopyRoof.position.set(0, 3.45, -2.5);
  canopyRoof.rotation.x = 0.14;
  canopyRoof.castShadow = true;
  root.add(canopyRoof);

  const pillarMat = mat("st_pillar", () => ({ color: "#2d4c3e" }));
  for (const px of [-6.0, -3.9, 2.9, 6.8]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 3.05, 10), pillarMat);
    post.position.set(px, 0.38 + 1.52, -2.35);
    post.castShadow = true;
    root.add(post);
  }

  // Station Nameboard ("DEOLI / PLATFORM 1") hanging beneath canopy
  const signMesh = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.68, 0.12), mat("st_sign_m", () => ({ map: signTex(), color: "#ffffff" })));
  signMesh.position.set(0.75, 2.85, -1.28);
  signMesh.castShadow = true;
  root.add(signMesh);

  // Cast-iron platform streetlamps (glowing warmly in dusk/night!)
  const lampGlobes: THREE.MeshBasicMaterial[] = [];
  for (const lx of [-8.2, -3.1, 2.1, 7.6]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.09, 2.85, 8), darkMetalMat());
    post.position.set(lx, 0.38 + 1.42, -2.35);
    post.castShadow = true;
    root.add(post);

    const gMat = new THREE.MeshBasicMaterial({ color: "#fff0c4" });
    lampGlobes.push(gMat);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), gMat);
    globe.position.set(lx, 0.38 + 2.95, -2.35);
    root.add(globe);
  }

  function darkMetalMat() {
    return mat("st_iron", () => ({ color: "#282c36" }));
  }

  // Wooden Platform Bench (x = -3.15, z = -2.28)
  const benchMat = mat("st_bench", () => ({ map: rep(planksHD(), 2, 1), color: "#a86f44" }));
  const bench = new THREE.Group();
  bench.position.set(-3.15, 0.38, -2.28);
  root.add(bench);
  const bSeat = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.09, 0.56), benchMat);
  bSeat.position.y = 0.45; bSeat.castShadow = true; bench.add(bSeat);
  const bBack = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.48, 0.08), benchMat);
  bBack.position.set(0, 0.78, -0.24); bBack.castShadow = true; bench.add(bBack);
  for (const bx of [-0.72, 0.72]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.45, 0.48), darkMetalMat());
    leg.position.set(bx, 0.225, 0); bench.add(leg);
  }

  // Fruit Stall (crate counter + striped awning) around x = 0.35..1.4, z = -1.1
  const stallGroup = new THREE.Group();
  stallGroup.position.set(0.35, 0.38, -1.1);
  root.add(stallGroup);
  const crate = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.62, 0.74), benchMat);
  crate.position.y = 0.31;
  crate.castShadow = true;
  crate.receiveShadow = true;
  stallGroup.add(crate);

  // Small awning posts behind the stall
  const awning = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.06, 1.05), mat("st_awn", () => ({ map: awningTex(), color: "#ffffff" })));
  awning.position.set(0.2, 2.08, -0.25);
  awning.rotation.x = 0.22;
  awning.castShadow = true;
  stallGroup.add(awning);
  for (const px of [-0.52, 0.92]) {
    const ap = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.05, 6), benchMat);
    ap.position.set(px, 1.02, -0.72);
    stallGroup.add(ap);
  }

  // Hero 3D Woven Fruit Basket resting cleanly atop wooden crate (world [0.35, 0.38 + 0.62 = 1.00, -1.10])
  const heroBasket = buildHeroFruitBasket();
  heroBasket.position.set(0.35, 1.00, -1.10);
  root.add(heroBasket);

  // Forgotten single orange + crimson ribbon resting softly on crate/platform in Twist Shot 8
  const loneOrange = new THREE.Group();
  loneOrange.position.set(0.35, 1.00, -1.10);
  loneOrange.scale.setScalar(1.65);
  const orMesh = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), phong("fr_orange", () => ({ color: "#f58a24", specular: "#fff0cc", shininess: 55 })));
  orMesh.position.set(-0.08, 0.085, 0.04);
  orMesh.castShadow = true;
  loneOrange.add(orMesh);
  const rib = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.02, 0.07), mat("st_ribbon", () => ({ color: "#d4423b" })));
  rib.position.set(0.08, 0.01, -0.02);
  rib.rotation.y = 0.45;
  loneOrange.add(rib);
  root.add(loneOrange);

  // Vintage Station Clock Stand (Shot 4 hero prop at [5.0, 0.38, -1.8])
  const clockStand = new THREE.Group();
  clockStand.position.set(5.0, 0.38, -1.8);
  root.add(clockStand);
  const cPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 1.45, 8), darkMetalMat());
  cPost.position.y = 0.725;
  cPost.castShadow = true;
  clockStand.add(cPost);
  const cDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.16, 18), darkMetalMat());
  cDrum.rotation.x = Math.PI / 2;
  cDrum.position.y = 1.45;
  clockStand.add(cDrum);
  const cFace = new THREE.Mesh(new THREE.CircleGeometry(0.29, 18), mat("st_cface", () => ({ map: clockFaceTex(), color: "#ffffff" })));
  cFace.position.set(0, 1.45, 0.085);
  clockStand.add(cFace);

  const clockHrHand = new THREE.Group();
  clockHrHand.position.set(0, 1.45, 0.095);
  const hrBar = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.16, 0.01), darkMetalMat());
  hrBar.position.y = 0.07;
  clockHrHand.add(hrBar);
  clockStand.add(clockHrHand);

  const clockMinHand = new THREE.Group();
  clockMinHand.position.set(0, 1.45, 0.105);
  const minBar = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.22, 0.01), darkMetalMat());
  minBar.position.y = 0.10;
  clockMinHand.add(minBar);
  clockStand.add(clockMinHand);

  // Brass/wooden luggage trolley around [2.3, 0.38, -1.95] (Shot 4 traveler walks past empty-handed)
  const cart = new THREE.Group();
  cart.position.set(2.3, 0.38, -1.95);
  root.add(cart);
  const cartDeck = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.09, 0.68), benchMat);
  cartDeck.position.y = 0.25; cart.add(cartDeck);
  const suit1 = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.36, 0.42), mat("st_case1", () => ({ color: "#8c5432" })));
  suit1.position.set(-0.1, 0.47, 0); suit1.castShadow = true; cart.add(suit1);
  const suit2 = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.26, 0.34), mat("st_case2", () => ({ color: "#4e6b7a" })));
  suit2.position.set(0.05, 0.78, 0); suit2.castShadow = true; cart.add(suit2);

  // Flowering Gulmohar & Cypress trees framing platform ends (Shot 3 summer + sky depth!)
  const trunkMat = mat("st_trunk", () => ({ color: "#5e3e28" }));
  const greenCanopy = mat("st_leaf_g", () => ({ color: "#4e8a42" }));
  const bloomCanopy = mat("st_leaf_bloom", () => ({ color: "#e35b38" }));
  for (const [tx, tz, sc, bloom] of [
    [-10.2, -4.8, 1.15, true],
    [-13.5, -1.5, 0.95, false],
    [9.4, -4.6, 1.25, true],
    [13.2, -2.0, 1.05, false],
    [-5.8, -10.5, 1.4, true],
    [6.5, -11.2, 1.35, false],
  ] as const) {
    const tr = new THREE.Group();
    tr.position.set(tx, 0, tz);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * sc, 0.28 * sc, 2.6 * sc, 8), trunkMat);
    trunk.position.y = 1.3 * sc; trunk.castShadow = true; tr.add(trunk);
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.55 * sc, 1), bloom ? bloomCanopy : greenCanopy);
    crown.position.y = 3.2 * sc; crown.scale.set(1.25, 0.85, 1.15); crown.castShadow = true; tr.add(crown);
    root.add(tr);
  }

  // Vintage Train on Track 1 (z = 1.85)
  const trainBuilt = buildVintageTrain();
  trainBuilt.group.position.set(-2.5, 0.16, 1.85);
  root.add(trainBuilt.group);

  return {
    root,
    trainGroup: trainBuilt.group,
    wheels: trainBuilt.wheels,
    carriageWins: trainBuilt.carriageWins,
    headlampMat: trainBuilt.headlampMat,
    tailLampMat: trainBuilt.tailLampMat,
    lampGlobes,
    stallGroup,
    heroBasket,
    loneOrange,
    clockMinHand,
    clockHrHand,
    winGlowMat,
  };
}

export type CabinRefs = {
  root: THREE.Group;
  outsideGroup: THREE.Group;
  cabinLampMat: THREE.MeshBasicMaterial;
  outsideLamps: THREE.MeshBasicMaterial[];
};

// Shots 9-10: Warm teak wooden train compartment + open sash window looking out at unfamiliar station
export function buildCabinScene(parent: THREE.Object3D): CabinRefs {
  const root = new THREE.Group();
  parent.add(root);

  const teakMat = mat("cb_teak", () => ({ map: rep(planksHD(), 2, 2), color: "#8c5330" }));
  const darkTeak = mat("cb_dteak", () => ({ color: "#4f2c17" }));
  const seatVelvet = mat("cb_velvet", () => ({ color: "#8f3b38" }));
  const brass = phong("cb_brass", () => ({ color: "#e3b549", specular: "#fff2c2", shininess: 65 }));

  // Cabin floor, ceiling & rear walls forming window opening x: -1.15..+0.45, y: 1.05..2.05 at z = -0.35
  const floor = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.12, 4.2), darkTeak);
  floor.position.set(0, -0.06, 1.4);
  root.add(floor);

  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.18, 4.2), mat("cb_ceil", () => ({ color: "#ebd8ba" })));
  ceiling.position.set(0, 2.55, 1.4);
  root.add(ceiling);

  // Lower wall wainscot below window
  const wainscot = new THREE.Mesh(new THREE.BoxGeometry(5.5, 1.05, 0.18), teakMat);
  wainscot.position.set(0, 0.525, -0.35);
  root.add(wainscot);

  // Upper wall header above window
  const header = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.55, 0.18), teakMat);
  header.position.set(0, 2.32, -0.35);
  root.add(header);

  // Left & Right side pillars flanking the wide carriage window opening [-1.15..+0.45]
  const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.05, 0.2), teakMat);
  leftPillar.position.set(-2.15, 1.56, -0.35);
  root.add(leftPillar);
  const rightPillar = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.05, 0.2), teakMat);
  rightPillar.position.set(1.75, 1.56, -0.35);
  root.add(rightPillar);

  // Brass sill & half-lowered wooden sash bar
  const sill = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.06, 0.26), brass);
  sill.position.set(-0.35, 1.05, -0.35);
  root.add(sill);

  // Cushioned compartment seat + backrest right on the right side for Traveler
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.44, 0.72), seatVelvet);
  seat.position.set(0.25, 0.22, 0.18);
  root.add(seat);
  const backrest = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.62, 0.16), seatVelvet);
  backrest.position.set(0.25, 0.62, -0.18);
  root.add(backrest);

  // Warm overhead cabin globe light
  const cabinLampMat = new THREE.MeshBasicMaterial({ color: "#ffdfa8" });
  const cLamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), cabinLampMat);
  cLamp.position.set(0.1, 2.42, 0.35);
  root.add(cLamp);

  // Exterior scrolling unfamiliar station world outside window (z < -2.0)
  const outsideGroup = new THREE.Group();
  root.add(outsideGroup);

  const extGround = new THREE.Mesh(new THREE.PlaneGeometry(160, 48), mat("cb_ext_g", () => ({ color: "#2d3c3b" })));
  extGround.rotation.x = -Math.PI / 2;
  extGround.position.set(0, -0.1, -14);
  outsideGroup.add(extGround);

  const extPlat = new THREE.Mesh(
    new THREE.BoxGeometry(44, 0.45, 5.0),
    mat("cb_ext_p", () => ({ map: rep(cobbleHD(), 16, 2), color: "#9c9489" }))
  );
  extPlat.position.set(-6, 0.22, -5.8);
  outsideGroup.add(extPlat);

  const extSign = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.68, 0.12), mat("cb_ext_s", () => ({ map: unfamiliarSignTex(), color: "#ffffff" })));
  extSign.position.set(-3.2, 2.15, -5.2);
  outsideGroup.add(extSign);
  for (const sx of [-4.0, -2.4]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.0, 6), darkTeak);
    p.position.set(sx, 1.0, -5.2);
    outsideGroup.add(p);
  }

  const outsideLamps: THREE.MeshBasicMaterial[] = [];
  for (const lx of [-14, -7.5, -1.2, 4.8, 10.5]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 2.5, 8), mat("cb_iron", () => ({ color: "#222733" })));
    post.position.set(lx, 1.5, -6.2);
    outsideGroup.add(post);
    const lMat = new THREE.MeshBasicMaterial({ color: "#ffe09a" });
    outsideLamps.push(lMat);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), lMat);
    bulb.position.set(lx, 2.8, -6.2);
    outsideGroup.add(bulb);
  }

  // Soft silhouette hills far behind unfamiliar platform
  const extHills = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), mat("cb_hill", () => ({ color: "#2c3d4a" })));
  extHills.scale.set(48, 9, 12);
  extHills.position.set(-4, 1.5, -26);
  outsideGroup.add(extHills);

  return { root, outsideGroup, cabinLampMat, outsideLamps };
}

export function updateStationMotion(refs: StationRefs, f: number) {
  // Position & animate train along Track 1 per shot
  let trainX = -3.8;
  if (f < 183) {
    // Hook: vintage train sits stopped at left edge of frame with vestibule just visible
    trainX = -3.8 + smooth(f / 183) * 0.4;
  } else if (f < 364) {
    // Shot 2 (fruit basket close-up): train pulled forward/clear so zero obstruction
    trainX = -14.5;
  } else if (f < 468) {
    // Shot 3 (every summer returns): train glides smoothly into station & brakes!
    const u = easeOut3((f - 364) / 68);
    trainX = -22 + 21.5 * u;
  } else if (f < 561) {
    // Shot 4: resting beside station while Traveler walks by
    trainX = -12.5;
  } else if (f < 676) {
    // Shot 5: station empty of foreground train, open golden platform
    trainX = -46;
  } else if (f < 846) {
    // Shot 6 (passing trains!): thunder diagonally past Traveler f678..788 and clear off right!
    const u = clamp01((f - 678) / 110);
    trainX = -10 + 72 * u;
  } else {
    // Shots 7-8: empty tracks
    trainX = 68;
  }
  refs.trainGroup.position.x = trainX;
  const wheelRot = -trainX * 1.4;
  for (const w of refs.wheels) w.rotation.z = wheelRot;

  // Stall & hero basket visibility: 3D hero basket stars in Shot 2 hero close-up (f183..364); lone orange in Shot 8!
  const metHero = f >= 183 && f < 364;
  refs.heroBasket.visible = metHero;
  refs.loneOrange.visible = f >= 994 && f < 1041;
  refs.stallGroup.visible = f < 676 || f >= 994;

  // Animated station clock hands in Shot 4 ("Not for the journey...")
  const tClock = f >= 468 ? (f - 468) * 0.09 : 0;
  refs.clockMinHand.rotation.z = -tClock;
  refs.clockHrHand.rotation.z = -tClock * 0.14;
}
