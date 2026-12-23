// 2D cartoon cast + diegetic memory/ticket cards & steam puffs for StationShort.
import * as THREE from "three";
import { Pool, Actor, Fx, SU } from "../bridge/cast";
import {
  Pen, bodyFront, BRAND_TRAVELER, FRUIT_SELLER, PARENT, KID, SKINS, INK,
  fxPuff, fxContact, Outfit, Expr, Prop,
} from "../bridge/toon";
import {
  CUE_STRANGER_F, CUE_BOUGHT_F, CUE_TRAIN_F, CUE_NAME_F, CUE_JUST_IN_CASE_F,
  shotAt, clamp01, smooth,
} from "./story";

export { Pool, Actor, Fx };

const PASSERBY_1: Outfit = { jacket: "#5c708a", pants: "#383e4a", boots: INK, hat: "tophat", skin: SKINS[0], build: "stout" };
const PASSERBY_2: Outfit = { jacket: "#688259", pants: "#3d3f4d", boots: INK, hat: "bonnet", skin: SKINS[2] };

const LID = [0.5, 1, 1, 0.5];
function lidAt(f: number, seed: number): number {
  let s = Math.round(14 * ((Math.sin(seed * 71.3) * 43758) % 1 + 1));
  for (let n = 0; s <= f && n < 200; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += 30 + Math.round(45 * Math.abs(Math.sin((seed + n) * 19.7)));
  }
  return 0;
}

// Diegetic prop: crisp vintage railway ticket ("Not for the journey. Not for the destination.")
function drawReturnTicket(p: Pen) {
  const g = p.g;
  g.fillStyle = "#efe0b9";
  g.strokeStyle = INK;
  g.lineWidth = 9;
  g.beginPath();
  g.roundRect(14, 14, 352, 182, 18);
  g.fill();
  g.stroke();

  g.fillStyle = "#9c3b34";
  g.fillRect(24, 24, 332, 40);
  g.fillStyle = "#fff6e3";
  g.font = "bold 22px sans-serif";
  g.textAlign = "center";
  g.fillText("INDIAN RAILWAYS • RETURN", 190, 52);

  g.fillStyle = INK;
  g.font = "bold 46px Georgia, serif";
  g.fillText("DEOLI", 190, 118);
  g.fillStyle = "#5c4a3d";
  g.font = "bold 20px sans-serif";
  g.fillText("SECOND CLASS  •  NO. 042", 190, 162);
}

// Diegetic prop: blank unaddressed keepsake card ("And before you can learn their name...")
function drawBlankNameTag(p: Pen) {
  const g = p.g;
  g.fillStyle = "#f7f0de";
  g.strokeStyle = INK;
  g.lineWidth = 9;
  g.beginPath();
  g.roundRect(14, 14, 332, 172, 20);
  g.fill();
  g.stroke();

  // Small brass eyelet hole
  g.fillStyle = "#d9a94e";
  g.beginPath();
  g.arc(54, 100, 14, 0, Math.PI * 2);
  g.fill();
  g.stroke();

  g.fillStyle = "#6e5c52";
  g.font = "bold 20px Georgia, serif";
  g.textAlign = "left";
  g.fillText("NAME:", 92, 86);
  // Dashed blank unwritten line!
  g.setLineDash([12, 8]);
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(92, 134);
  g.lineTo(312, 134);
  g.stroke();
  g.setLineDash([]);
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

export function stageStation(f: number): { actors: PlacedActor[]; fx: PlacedFx[] } {
  const s = shotAt(f);
  const actors: PlacedActor[] = [];
  const fx: PlacedFx[] = [];

  const addActor = (
    name: string,
    outfit: Outfit,
    x: number, y: number, z: number,
    expr: Expr,
    scale = 0.96,
    mirror = false,
    mode: "stand" | "stroll" | "sit" = "stand",
    phase = 0,
    facing: -1 | 0 | 1 = 0,
    look = 0,
    prop: Prop = null,
    tilt = 0,
    headTilt = 0,
  ) => {
    const seed = name.split("").reduce((a, ch) => a + ch.charCodeAt(0), 7);
    const blink = lidAt(f, seed);
    const kPhase = mode === "stroll" ? Math.round(phase * 12) : Math.round(Math.sin(f * 0.08) * 3);
    const key = `st_${name}_${mode}_${expr}_${blink}_${facing}_${look}_${prop ?? "none"}_${kPhase}`;
    actors.push({
      key, w: 380, h: 630, k: 0.63, x, y, z, scale, mirror,
      draw: (p) => bodyFront(p, outfit, {
        mode, phase: mode === "stroll" ? phase : (f * 0.025), expr, blink, facing, look, prop, tilt, headTilt, seed,
      }),
    });
    if (mode !== "sit") {
      fx.push({
        key: "st_contact|blob|", cw: 128, ch: 128, x, y: y + 0.015, z, w: 0.95 * scale, h: 0.95 * scale,
        flat: true, soft: true, draw: (p) => fxContact(p, "#545263"),
      });
    }
  };

  if (s.scene === "cabin") {
    // Shots 9-10: Traveler seated inside warm train cabin looking softly out the open window toward -z / screen-left
    const leaned = f >= CUE_JUST_IN_CASE_F - 2;
    const expr: Expr = leaned ? "smile_closed" : "neutral";
    addActor(
      "traveler_cabin",
      BRAND_TRAVELER,
      0.20,
      0.45,
      0.16,
      expr,
      0.86,
      false,
      "sit",
      0,
      -1,
      -1,
      null,
      leaned ? -4 : -2,
      leaned ? -5 : -2,
    );
    return { actors, fx };
  }

  // Station Platform Cast (standing on platform surface y = 0.38!)
  const platY = 0.38;

    if (s.id === 1) {
    // Hook: Traveler on left gazing toward Stranger holding her fruit basket under golden canopy
    const tExpr: Expr = f >= CUE_STRANGER_F ? "smile_closed" : "neutral";
    const sExpr: Expr = f >= CUE_STRANGER_F ? "smile" : "neutral";
    addActor("traveler", BRAND_TRAVELER, -0.82, platY, -0.95, tExpr, 0.96, false, "stand", 0, 1, 1);
    addActor("stranger", FRUIT_SELLER, 1.05, platY, -1.35, sExpr, 0.94, false, "stand", 0, -1, -1, "basket");
    // Background passengers near rear left adding liveliness without cluttering center band
    addActor("pass1", PASSERBY_1, -4.4, platY, -3.2, "neutral", 0.92, false, "stroll", (f * 0.025) % 1, 1, 0);
  } else if (s.id === 2) {
    // Fruit basket conversation: Traveler & Stranger standing gently across 3D hero basket crate
    const boughtExpr: Expr = f >= CUE_BOUGHT_F ? "smile" : "smile_closed";
    addActor("traveler", BRAND_TRAVELER, -0.35, platY, -1.35, boughtExpr, 0.96, false, "stand", 0, 1, 1);
    addActor("stranger", FRUIT_SELLER, 1.15, platY, -1.35, "smile", 0.94, false, "stand", 0, -1, -1, null);
  } else if (s.id === 3) {
    // Summer arrival: Traveler steps forward eagerly on sunny platform scanning for her
    const strollPhase = ((f - 364) * 0.028) % 1;
    const walkX = -1.8 + smooth((f - 364) / 70) * 1.4;
    addActor("traveler", BRAND_TRAVELER, walkX, platY, -1.15, "smile_closed", 0.96, false, "stroll", strollPhase, 1, 1);
    addActor("pass2", PASSERBY_2, 3.8, platY, -2.5, "neutral", 0.92, false, "stand", 0, -1, 0);
    addActor("kid", KID, 4.6, platY, -2.7, "grin", 0.88, false, "stand", 0, -1, 0);
    // Crisp billowing steam puffs rising from locomotive funnel on arrival
    for (let i = 0; i < 3; i++) {
      const u = ((f - 364) * 0.025 + i * 0.33) % 1;
      fx.push({
        key: `st_steam_${Math.floor(f / 2)}_${i}`, cw: 260, ch: 220,
        x: -22 + 21.5 * easeOutLocal((f - 364) / 68) - 0.75 + u * 0.5,
        y: 2.9 + u * 2.4,
        z: 1.85,
        w: 0.9 + 1.1 * u,
        h: 0.75 + 0.9 * u,
        soft: true,
        draw: (p) => fxPuff(p, u),
      });
    }
  } else if (s.id === 4) {
    // "Not for the journey. Not for the destination."
    const strollPhase = ((f - 468) * 0.03) % 1;
    const walkX = 1.6 - smooth((f - 468) / 85) * 2.4;
    addActor("traveler", BRAND_TRAVELER, walkX, platY, -1.35, "neutral", 0.96, false, "stroll", strollPhase, -1, -1);
    const pop = clamp01((f - 472) / 8);
    fx.push({
      key: "st_ticket", cw: 380, ch: 210,
      x: 4.96, y: 1.00, z: -1.30,
      w: 0.62 * (0.7 + 0.3 * pop), h: 0.34 * (0.7 + 0.3 * pop),
      draw: drawReturnTicket,
    });
  } else if (s.id === 5) {
    // "Perhaps… just to see if the universe had left her there."
    addActor("traveler", BRAND_TRAVELER, -1.35, platY, -1.45, "nervous", 0.96, false, "stand", 0, 1, 1);
  } else if (s.id === 6) {
    // "But some people are like passing trains..."
    const windTilt = f >= CUE_TRAIN_F && f < 800 ? -4 : 0;
    addActor("traveler", BRAND_TRAVELER, -1.45, platY, -0.95, "nervous", 0.96, false, "stand", 0, 1, 1, null, windTilt, -2);
    // Express locomotive steam trail racing past
    for (let i = 0; i < 4; i++) {
      const u = ((f - 676) * 0.04 + i * 0.25) % 1;
      const trX = -10 + 72 * clamp01((f - 678) / 110);
      if (trX > -12 && trX < 28) {
        fx.push({
          key: `st_exp_steam_${Math.floor(f / 2)}_${i}`, cw: 260, ch: 220,
          x: trX - 0.8 - u * 3.5, y: 2.95 + u * 1.4, z: 1.85,
          w: 1.1 + 1.2 * u, h: 0.85 + 0.9 * u, soft: true,
          draw: (p) => fxPuff(p, u),
        });
      }
    }
  } else if (s.id === 7) {
    // Dusk: Traveler seated cleanly in front of bench backrest under warm streetlamp + full blank name tag
    addActor("traveler", BRAND_TRAVELER, -3.15, 0.45, -1.86, "nervous", 0.94, false, "sit", 0, 1, 1);
    if (f >= CUE_NAME_F - 3) {
      const pop = clamp01((f - (CUE_NAME_F - 3)) / 9);
      fx.push({
        key: "st_nametag", cw: 360, ch: 200,
        x: -2.36, y: 1.48, z: -1.66,
        w: 0.56 * (0.7 + 0.3 * pop), h: 0.31 * (0.7 + 0.3 * pop),
        draw: drawBlankNameTag,
      });
    }
  } else if (s.id === 8) {
    // Twist reveal: night cobalt, Traveler solitary under streetlamp looking toward lone forgotten orange on empty stall
    addActor("traveler", BRAND_TRAVELER, -1.95, platY, -1.35, "nervous", 0.96, false, "stand", 0, 1, 1);
    addActor("far_guard", PARENT, 6.2, platY, -3.4, "neutral", 0.88, false, "stand", 0, -1, 0);
  }

  return { actors, fx };
}

function easeOutLocal(x: number) {
  const u = clamp01(x);
  return 1 - (1 - u) ** 3;
}

export function applyStage(
  pool: Pool,
  actorPool: Actor[],
  fxPool: Fx[],
  parent: THREE.Object3D,
  staged: { actors: PlacedActor[]; fx: PlacedFx[] },
  camPos: THREE.Vector3,
  camRight: THREE.Vector3,
) {
  while (actorPool.length < staged.actors.length) actorPool.push(new Actor(parent));
  while (fxPool.length < staged.fx.length) fxPool.push(new Fx(parent));

  staged.actors.forEach((p, i) => {
    const a = actorPool[i];
    a.r = pool.req(p.key, p.w, p.h, p.k, p.draw);
    a.mesh.visible = true;
    a.mesh.position.set(p.x, p.y, p.z);
    const yaw = Math.atan2(camPos.x - p.x, camPos.z - p.z);
    a.mesh.rotation.set(0, yaw, 0);
    a.mesh.scale.set((p.mirror ? -1 : 1) * p.scale, p.scale, p.scale);
  });
  for (let i = staged.actors.length; i < actorPool.length; i++) actorPool[i].mesh.visible = false;

  staged.fx.forEach((p, i) => {
    const fxItem = fxPool[i];
    fxItem.r = pool.req(p.key, p.cw, p.ch, 1, p.draw);
    fxItem.use(Boolean(p.soft));
    fxItem.mesh.visible = true;
    fxItem.mesh.position.set(p.x, p.y, p.z);
    fxItem.mesh.scale.set(p.w, p.h, 1);
    if (p.flat) {
      fxItem.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
    } else {
      const yaw = Math.atan2(camPos.x - p.x, camPos.z - p.z);
      fxItem.mesh.rotation.set(0, yaw, p.rot ?? 0);
    }
  });
  for (let i = staged.fx.length; i < fxPool.length; i++) fxPool[i].mesh.visible = false;

  pool.flush();
  for (let i = 0; i < staged.actors.length; i++) actorPool[i].bind();
  for (let i = 0; i < staged.fx.length; i++) fxPool[i].bind();
  void camRight;
  void SU;
}
