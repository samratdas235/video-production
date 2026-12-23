// 2D cartoon cast + diegetic close-up cards & FX sprites for SampleShort.
// Reuses Pool / Actor / Fx / Pen / bodyFront / bodySide from ../bridge/.
import * as THREE from "three";
import { Pool, Actor, Fx, SU } from "../bridge/cast";
import {
  Pen, bodyFront, bodySide, KID, PARENT, SKINS, INK, fxPuff, fxBurst, fxContact, fxStars,
  Outfit, Expr,
} from "../bridge/toon";
import {
  FPS, HOOK_MELT_F, SMOKE_START_F, EGG_SIZZLE_F, MIRROR_SAG_F, BILL_POP_F, TEMP_POP_F, VEGAS_SINGE_F,
  shotAt, clamp01,
} from "./story";

export { Pool, Actor, Fx };

const OWNER: Outfit = { jacket: "#325c8f", pants: "#353944", boots: INK, hat: "hair", hair: "#4a3020", skin: SKINS[0] };
const DEVELOPER: Outfit = { jacket: "#2e3645", pants: "#2b303a", boots: INK, hat: "tophat", skin: SKINS[2], build: "stout", moustache: "#5a4638" };
const REPORTER: Outfit = { jacket: "#9c4b3c", pants: "#3b3f4f", boots: INK, hat: "cap", cap: "#3e4858", skin: SKINS[1] };
const SHOPKEEPER: Outfit = { jacket: "#4f7a5a", pants: "#3b3f4f", boots: INK, hat: "hair", hair: "#7a5c44", skin: SKINS[3] };
const SWIMMER: Outfit = { jacket: "#e87846", pants: "#2d7ca8", boots: "#e8c89e", hat: "hair", hair: "#2b201c", skin: SKINS[1] };

// 4-frame blink every 0.8-2.2s
const LID = [0.5, 1, 1, 0.5];
function lidAt(f: number, seed: number): number {
  let s = Math.round(12 * ((Math.sin(seed * 71.3) * 43758) % 1 + 1));
  for (let n = 0; s <= f && n < 200; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += 25 + Math.round(40 * Math.abs(Math.sin((seed + n) * 19.7)));
  }
  return 0;
}

// Diegetic close-up card: £946 Repair Bill (Beat 6)
function drawRepairBill(p: Pen) {
  const g = p.g;
  g.fillStyle = "#f9f3e3";
  g.strokeStyle = INK;
  g.lineWidth = 10;
  g.beginPath();
  g.roundRect(14, 14, 372, 242, 24);
  g.fill();
  g.stroke();
  // Header strip
  g.fillStyle = "#c93b3b";
  g.beginPath();
  g.roundRect(24, 24, 352, 54, 14);
  g.fill();
  g.fillStyle = "#ffffff";
  g.font = "bold 28px sans-serif";
  g.textAlign = "center";
  g.fillText("JAGUAR REPAIR", 200, 61);
  // Big £946
  g.fillStyle = INK;
  g.font = "bold 92px sans-serif";
  g.fillText("£946", 200, 178);
  g.fillStyle = "#5a4d45";
  g.font = "bold 22px sans-serif";
  g.fillText("WING MIRROR + PANEL", 200, 226);
}

// Diegetic badge: 72°C! (Beat 9)
function drawTempBadge(p: Pen) {
  const g = p.g;
  g.fillStyle = "#d9342b";
  g.strokeStyle = INK;
  g.lineWidth = 10;
  g.beginPath();
  g.roundRect(12, 12, 256, 126, 26);
  g.fill();
  g.stroke();
  g.fillStyle = "#fff6d6";
  g.font = "bold 72px sans-serif";
  g.textAlign = "center";
  g.fillText("72°C", 140, 100);
}

// Dark smoke / sizzle puff
function drawSmoke(p: Pen, t: number, dark: boolean) {
  const c = dark ? "70,64,62" : "245,235,215";
  for (let i = 0; i < 4; i++) {
    const u = (t + i * 0.25) % 1;
    const x = 150 + Math.sin(u * 6 + i) * 28;
    const y = 240 - u * 180;
    const r = (22 + 20 * u) * (1 - 0.35 * u);
    const a = (1 - u) * 0.72;
    p.ell(x, y, r, r * 0.85, `rgba(${c},${a.toFixed(3)})`, 0);
  }
}

export type PlacedActor = {
  key: string; w: number; h: number; k: number;
  x: number; y: number; z: number; scale: number; mirror?: boolean;
  draw: (p: Pen) => void;
};
export type PlacedFx = {
  key: string; cw: number; ch: number;
  x: number; y: number; z: number; w: number; h: number;
  flat?: boolean; soft?: boolean; rot?: number;
  draw: (p: Pen) => void;
};

export function stageSample(f: number, camPos: THREE.Vector3): { actors: PlacedActor[]; fx: PlacedFx[] } {
  const s = shotAt(f);
  const actors: PlacedActor[] = [];
  const fx: PlacedFx[] = [];
  const t = f / FPS;

  const addActor = (id: string, outfit: Outfit, x: number, y: number, z: number, expr: Expr, scale = 1, side = false, mirror = false, mode: "stand" | "march" = "stand", phase = 0, look = 0) => {
    const d = camPos.distanceTo(new THREE.Vector3(x, y + 1.1, z)) / scale;
    const [w, h, k] = d < 3.8 ? [1200, 2000, 2.0] : d < 8 ? [600, 1000, 1.0] : [360, 600, 0.6];
    const blink = lidAt(f, id.charCodeAt(0));
    const key = `${id}|${side ? "S" : "F"}|${expr}|${blink.toFixed(1)}|${Math.round(phase * 12)}|${look}|${w}`;
    actors.push({
      key, w, h, k, x, y, z, scale, mirror,
      draw: (p) => side
        ? bodySide(p, outfit, { expr, mode, phase, blink, seed: id.charCodeAt(0) })
        : bodyFront(p, outfit, { expr, blink, look, seed: id.charCodeAt(0) }),
    });
    // Ground contact shadow right beneath soles
    fx.push({
      key: `blob|contact|${id}`, cw: 128, ch: 128, x, y: y + 0.02, z, w: 0.55 * scale, h: 0.42 * scale, flat: true, soft: true,
      draw: (p) => fxContact(p, "#34364a"),
    });
  };

  if (s.scene === "london") {
    // 1. Car owner near Jaguar (Shots 1, 2, 5, 6)
    if (s.id === 1 || s.id === 2 || s.id === 5 || s.id === 6) {
      const expr: Expr = s.id === 1 ? (f >= HOOK_MELT_F ? "shock" : "nervous")
        : s.id === 5 ? "shock"
        : s.id === 6 ? (f >= BILL_POP_F ? "pained" : "shock")
        : "neutral";
      addActor("owner", OWNER, -1.25, 0.16, 9.6, expr, 0.95, false, false, "stand", 0, s.id === 6 ? 1 : -1);
    }

    // 2. Developer handing check in Deadpan Shot 6
    if (s.id === 6) {
      addActor("dev", DEVELOPER, -0.35, 0.16, 9.7, "neutral", 0.98, true, true, "stand", 0, -1);
      if (f >= BILL_POP_F - 2) {
        const pop = clamp01((f - (BILL_POP_F - 2)) / 8);
        const sc = 0.7 + 0.3 * pop;
        fx.push({
          key: "bill946", cw: 400, ch: 270, x: -0.82, y: 2.15 + 0.03 * Math.sin(t * 4), z: 10.0,
          w: 0.60 * sc, h: 0.40 * sc,
          draw: drawRepairBill,
        });
      }
    }

    // 3. Shopkeeper & smoking doormat (Shot 3)
    if (s.id === 3) {
      addActor("shop", SHOPKEEPER, 3.3, 0.16, 6.4, f >= SMOKE_START_F ? "shock" : "nervous", 0.95, false, false, "stand", 0, 1);
      if (f >= SMOKE_START_F) {
        const u = ((f - SMOKE_START_F) % 45) / 45;
        fx.push({
          key: `smoke_mat_${Math.floor(f / 2)}`, cw: 300, ch: 300, x: 4.6, y: 0.75, z: 6.2, w: 1.2, h: 1.2, soft: true,
          draw: (p) => drawSmoke(p, u, true),
        });
      }
    }

    // 4. Reporter crouching/standing beside frying pan egg (Shot 4)
    if (s.id === 4) {
      addActor("rep", REPORTER, 0.65, 0.16, 8.9, f >= EGG_SIZZLE_F ? "grin" : "neutral", 0.92, true, false, "stand", 0, 1);
      if (f >= EGG_SIZZLE_F) {
        const u = ((f - EGG_SIZZLE_F) % 30) / 30;
        fx.push({
          key: `egg_sizzle_${Math.floor(f / 2)}`, cw: 300, ch: 300, x: 1.5, y: 0.58, z: 8.8, w: 0.75, h: 0.75, soft: true,
          draw: (p) => drawSmoke(p, u, false),
        });
      }
    }

    // 5. Mirror melt smoke + heat burst (Shots 1 & 5)
    if ((s.id === 1 && f >= HOOK_MELT_F) || (s.id === 5 && f >= MIRROR_SAG_F)) {
      const f0 = s.id === 1 ? HOOK_MELT_F : MIRROR_SAG_F;
      const u = ((f - f0) % 36) / 36;
      fx.push({
        key: `mir_smoke_${Math.floor(f / 2)}`, cw: 300, ch: 300, x: -1.8, y: 1.35, z: 8.95, w: 0.85, h: 0.85, soft: true,
        draw: (p) => drawSmoke(p, u, true),
      });
      if (f - f0 < 14) {
        const bt = (f - f0) / 14;
        fx.push({
          key: `mir_burst_${f}`, cw: 500, ch: 500, x: -1.8, y: 1.05, z: 9.05, w: 0.95, h: 0.95, soft: true,
          draw: (p) => fxBurst(p, bt, "#ffd470", 8, 25, 190),
        });
      }
    }

    // 6. Kid with Magnifying Glass + 72°C Badge (Shot 9)
    if (s.id === 9) {
      addActor("kid", KID, 10.25, 0.16, 9.25, f >= TEMP_POP_F ? "grin" : "smile", 0.95, true, true, "stand", 0, -1);
      const u = ((f - 1195) % 30) / 30;
      fx.push({
        key: `mag_smoke_${Math.floor(f / 2)}`, cw: 300, ch: 300, x: 9.25, y: 0.60, z: 9.65, w: 0.72, h: 0.72, soft: true,
        draw: (p) => drawSmoke(p, u, false),
      });
      if (f >= TEMP_POP_F - 2) {
        const pop = clamp01((f - (TEMP_POP_F - 2)) / 7);
        fx.push({
          key: "temp72", cw: 280, ch: 150, x: 9.55, y: 1.56, z: 9.65, w: 0.56 * (0.7 + 0.3 * pop), h: 0.30 * (0.7 + 0.3 * pop),
          draw: drawTempBadge,
        });
      }
    }
  } else if (s.scene === "vegas") {
    // Las Vegas swimmer by the pool -> shocked & singed hair at VEGAS_SINGE_F!
    const singed = f >= VEGAS_SINGE_F;
    addActor("swim", SWIMMER, -0.25, 0.05, 9.65, singed ? "shock" : "relief", 0.98, false, false, "stand", 0, 0);
    if (singed) {
      const u = ((f - VEGAS_SINGE_F) % 28) / 28;
      fx.push({
        key: `vegas_smoke_${Math.floor(f / 2)}`, cw: 300, ch: 300, x: -0.25, y: 2.08, z: 9.65, w: 0.85, h: 0.85, soft: true,
        draw: (p) => drawSmoke(p, u, true),
      });
      fx.push({
        key: `vegas_stars_${Math.floor(f / 2)}`, cw: 420, ch: 210, x: -0.25, y: 2.28, z: 9.65, w: 0.88, h: 0.44, soft: true,
        draw: (p) => fxStars(p, ((f - VEGAS_SINGE_F) % 30) / 30),
      });
      if (f - VEGAS_SINGE_F < 12) {
        fx.push({
          key: `vegas_burst_${f}`, cw: 500, ch: 500, x: -0.25, y: 1.95, z: 9.7, w: 0.95, h: 0.95, soft: true,
          draw: (p) => fxBurst(p, (f - VEGAS_SINGE_F) / 12, "#ffae52", 10, 30, 210),
        });
      }
    }
  }

  return { actors, fx };
}

export function applyStage(
  pool: Pool,
  actorPool: Actor[],
  fxPool: Fx[],
  parent: THREE.Object3D,
  staged: { actors: PlacedActor[]; fx: PlacedFx[] },
  camPos: THREE.Vector3,
  camRight: THREE.Vector3
) {
  while (actorPool.length < staged.actors.length) actorPool.push(new Actor(parent));
  while (fxPool.length < staged.fx.length) fxPool.push(new Fx(parent));

  staged.actors.forEach((p, i) => {
    const a = actorPool[i];
    a.r = pool.req(p.key, p.w, p.h, p.k, p.draw);
    a.mesh.visible = true;
    a.mesh.position.set(p.x, p.y, p.z);
    // Yaw-only billboard facing camera
    const yaw = Math.atan2(camPos.x - p.x, camPos.z - p.z);
    a.mesh.rotation.set(0, yaw, 0);
    a.mesh.scale.set((p.mirror ? -1 : 1) * p.scale, p.scale, p.scale);
  });
  for (let i = staged.actors.length; i < actorPool.length; i++) actorPool[i].mesh.visible = false;

  staged.fx.forEach((p, i) => {
    const fx = fxPool[i];
    fx.r = pool.req(p.key, p.cw, p.ch, 1, p.draw);
    fx.use(Boolean(p.soft));
    fx.mesh.visible = true;
    fx.mesh.position.set(p.x, p.y, p.z);
    fx.mesh.scale.set(p.w, p.h, 1);
    if (p.flat) {
      fx.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
    } else {
      const yaw = Math.atan2(camPos.x - p.x, camPos.z - p.z);
      fx.mesh.rotation.set(0, yaw, p.rot ?? 0);
    }
  });
  for (let i = staged.fx.length; i < fxPool.length; i++) fxPool[i].mesh.visible = false;

  pool.flush();
  for (let i = 0; i < staged.actors.length; i++) actorPool[i].bind();
  for (let i = 0; i < staged.fx.length; i++) fxPool[i].bind();
  void camRight;
  void SU;
}
