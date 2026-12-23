// Quiet minimalist figure sitting peacefully at the end of a weathered pier over mirror water.
// Clean Canvas2D rendering (zero path leaks!), soft rounded silhouette, subtle breathing + wind-lifted scarf.
import { Pen, INK } from "../bridge/toon";
import { DreamMood } from "./moods";

function strokeClean(g: CanvasRenderingContext2D, draw: () => void, lw: number, col = INK) {
  g.beginPath();
  draw();
  g.lineWidth = lw;
  g.strokeStyle = col;
  g.lineJoin = "round";
  g.lineCap = "round";
  g.stroke();
}

function drawScarf(
  g: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  phase: number,
  len: number,
  baseCol: string,
  shadeCol: string,
  rimCol: string,
) {
  const w1 = Math.sin(phase) * 9;
  const w2 = Math.sin(phase - 1.1) * 16;
  const w3 = Math.sin(phase - 2.0) * 12;

  const trace = () => {
    g.moveTo(sx, sy - 9);
    g.bezierCurveTo(sx + len * 0.35, sy - 10 + w1 * 0.45, sx + len * 0.72, sy - 13 + w2 * 0.7, sx + len, sy - 11 + w3);
    g.lineTo(sx + len, sy + 10 + w3);
    g.bezierCurveTo(sx + len * 0.72, sy + 13 + w2 * 0.7, sx + len * 0.35, sy + 14 + w1 * 0.45, sx, sy + 11);
    g.closePath();
  };

  g.save();
  g.beginPath();
  trace();
  g.fillStyle = baseCol;
  g.fill();
  g.save();
  g.clip();
  g.fillStyle = shadeCol;
  g.fillRect(sx - 6, sy + 2, len + 20, 32);
  g.beginPath();
  g.moveTo(sx, sy - 7);
  g.bezierCurveTo(sx + len * 0.35, sy - 8 + w1 * 0.45, sx + len * 0.72, sy - 11 + w2 * 0.7, sx + len, sy - 9 + w3);
  g.strokeStyle = rimCol;
  g.lineWidth = 3.8;
  g.stroke();
  g.restore();
  strokeClean(g, trace, 5.6, INK);
  g.restore();
}

export function drawPierFigure(p: Pen, frame: number, mood: DreamMood) {
  const g = p.g;
  const breath = Math.sin(frame * 0.048) * 3.0;
  const wind = frame * 0.07;
  const headDrift = Math.sin(frame * 0.026) * 0.02;

  const rim =
    mood === "midnight" ? "#b8d4ff" : mood === "twilight" ? "#f5b8c2" : mood === "home" ? "#ffe0c2" : "#ffdad0";
  const coat =
    mood === "midnight" ? "#263252" : mood === "twilight" ? "#3b3859" : mood === "home" ? "#3c3b59" : "#444263";
  const coatShade =
    mood === "midnight" ? "#151d36" : mood === "twilight" ? "#24223c" : mood === "home" ? "#25243b" : "#2c2a45";
  const scarf = mood === "midnight" ? "#c97478" : "#d98284";
  const scarfShade = "#87434d";
  const hair = "#1a1829";
  const pants = "#1e2438";

  // Soft pier-edge contact shadow
  g.save();
  g.fillStyle = "rgba(8, 6, 18, 0.36)";
  g.beginPath();
  g.ellipse(278, 494, 96, 16, 0, 0, Math.PI * 2);
  g.fill();
  g.restore();

  // Gentle waving scarf drifting softly right
  drawScarf(g, 300, 300 + breath * 0.6, wind, 108, scarf, scarfShade, rim);
  drawScarf(g, 290, 312 + breath * 0.6, wind - 0.8, 74, scarfShade, "#5c2b35", rim);

  // Legs gently dangling down off the end of the wooden pier (calm swing!)
  const legSway = Math.sin(frame * 0.036) * 4.5;
  for (const [lx, sgn] of [[242, 1], [312, -1]] as const) {
    const leg = () => {
      g.moveTo(lx - 18, 470);
      g.quadraticCurveTo(lx - 20 + legSway * sgn * 0.4, 526, lx - 14 + legSway * sgn, 566);
      g.quadraticCurveTo(lx + legSway * sgn, 576, lx + 16 + legSway * sgn, 566);
      g.quadraticCurveTo(lx + 22 + legSway * sgn * 0.4, 526, lx + 20, 470);
      g.closePath();
    };
    g.beginPath();
    leg();
    g.fillStyle = pants;
    g.fill();
    strokeClean(g, leg, 5.8);
  }

  // Soft oversized coat torso leaning slightly forward in quiet wonder
  const torso = () => {
    g.moveTo(202, 478);
    g.quadraticCurveTo(188, 368 + breath, 224, 306 + breath);
    g.quadraticCurveTo(278, 282 + breath, 332, 306 + breath);
    g.quadraticCurveTo(368, 368 + breath, 354, 478);
    g.quadraticCurveTo(278, 502, 202, 478);
    g.closePath();
  };
  g.beginPath();
  torso();
  g.fillStyle = coat;
  g.fill();
  g.save();
  g.clip();
  g.fillStyle = coatShade;
  g.beginPath();
  g.moveTo(286, 270);
  g.quadraticCurveTo(334, 380, 232, 500);
  g.lineTo(410, 500);
  g.lineTo(410, 270);
  g.closePath();
  g.fill();
  // Soft top/shoulder rim light catching the starlight/horizon glow
  g.beginPath();
  g.moveTo(198, 354 + breath);
  g.quadraticCurveTo(228, 294 + breath, 326, 302 + breath);
  g.strokeStyle = rim;
  g.lineWidth = 7.0;
  g.stroke();
  g.restore();
  strokeClean(g, torso, 6.4);

  // Relaxed hands resting softly on wooden pier planks beside hips
  for (const [hx, hy] of [[186, 480], [370, 480]] as const) {
    const arm = () => {
      g.moveTo(hx > 278 ? 336 : 220, 328 + breath);
      g.quadraticCurveTo(hx > 278 ? 378 : 178, 398, hx, hy);
    };
    strokeClean(g, arm, 26, INK);
    strokeClean(g, arm, 14, hx > 278 ? coatShade : coat);
  }

  // Cozy scarf collar
  const collar = () => g.ellipse(278, 300 + breath * 0.9, 54, 21, 0, 0, Math.PI * 2);
  g.beginPath();
  collar();
  g.fillStyle = scarf;
  g.fill();
  g.save();
  g.clip();
  g.fillStyle = scarfShade;
  g.fillRect(220, 302 + breath * 0.9, 120, 24);
  g.restore();
  strokeClean(g, collar, 6.0);

  // Peaceful rounded head tilted faintly upward toward the twin stars
  g.save();
  g.translate(278, 282 + breath * 0.95);
  g.rotate(-0.04 + headDrift);
  const hairPath = () => {
    g.moveTo(-58, -42);
    g.bezierCurveTo(-70, -88, -42, -132, 0, -134);
    g.bezierCurveTo(44, -136, 72, -90, 60, -42);
    g.bezierCurveTo(54, -12, 32, 4, 0, 6);
    g.bezierCurveTo(-32, 4, -52, -12, -58, -42);
    g.closePath();
  };
  g.beginPath();
  hairPath();
  g.fillStyle = hair;
  g.fill();
  g.save();
  g.clip();
  g.beginPath();
  g.arc(0, -68, 58, Math.PI * 1.02, Math.PI * 1.98);
  g.strokeStyle = rim;
  g.lineWidth = 7.5;
  g.lineCap = "round";
  g.stroke();
  g.restore();
  strokeClean(g, hairPath, 6.2);
  g.restore();
}
