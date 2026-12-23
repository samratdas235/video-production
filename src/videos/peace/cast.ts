// Hand-crafted 2D cel-shaded boy sitting on a grassy hilltop mound watching the sky.
// Clean Canvas2D rendering (no path leak from clip blocks!), soft Ghibli/storybook proportions:
// - Rounded windswept hair (no spikes!), cozy knit sweater, relaxed natural arms
// - Smooth waving scarf trailing gently in the evening breeze
// - Two crisp views:
//     "back34"  -> Shots 1 & 3 (peaceful silhouette watching sunset & starlit sky)
//     "profile" -> Shot 2 (serene 3/4 profile with softly closed eyes & gentle smile)
import { Pen, INK } from "../bridge/toon";

export type BoyView = "back34" | "profile";

function strokePath(g: CanvasRenderingContext2D, draw: () => void, lw: number, col = INK) {
  g.beginPath();
  draw();
  g.lineWidth = lw;
  g.strokeStyle = col;
  g.lineJoin = "round";
  g.lineCap = "round";
  g.stroke();
}

function drawWindScarf(
  g: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  windPhase: number,
  dir: number,
  len: number,
  baseCol: string,
  shadeCol: string,
  rimCol: string,
) {
  const w1 = Math.sin(windPhase) * 11;
  const w2 = Math.sin(windPhase - 1.1) * 18;
  const w3 = Math.sin(windPhase - 2.0) * 14;

  const trace = () => {
    g.moveTo(sx, sy - 11);
    g.bezierCurveTo(
      sx + dir * len * 0.36, sy - 10 + w1 * 0.45,
      sx + dir * len * 0.72, sy - 14 + w2 * 0.75,
      sx + dir * len, sy - 15 + w3,
    );
    g.lineTo(sx + dir * len, sy + 10 + w3);
    g.bezierCurveTo(
      sx + dir * len * 0.72, sy + 14 + w2 * 0.75,
      sx + dir * len * 0.36, sy + 15 + w1 * 0.45,
      sx, sy + 12,
    );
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
  g.beginPath();
  g.moveTo(sx - dir * 10, sy + 2);
  g.bezierCurveTo(
    sx + dir * len * 0.36, sy + 4 + w1 * 0.45,
    sx + dir * len * 0.72, sy + 2 + w2 * 0.75,
    sx + dir * len + dir * 12, sy + 2 + w3,
  );
  g.lineTo(sx + dir * len + dir * 12, sy + 32 + w3);
  g.lineTo(sx - dir * 10, sy + 32);
  g.closePath();
  g.fill();

  // Warm rim highlight along upper wind-swept edge
  g.beginPath();
  g.moveTo(sx, sy - 9);
  g.bezierCurveTo(
    sx + dir * len * 0.36, sy - 8 + w1 * 0.45,
    sx + dir * len * 0.72, sy - 12 + w2 * 0.75,
    sx + dir * len, sy - 13 + w3,
  );
  g.strokeStyle = rimCol;
  g.lineWidth = 4.2;
  g.stroke();
  g.restore();

  strokePath(g, trace, 6.2, INK);

  // Soft fringe tassels at tip
  for (let i = -1; i <= 1; i++) {
    const fy = sy - 2 + i * 7.5 + w3;
    g.beginPath();
    g.moveTo(sx + dir * len, fy);
    g.lineTo(sx + dir * (len + 13), fy + 2 + Math.sin(windPhase + i) * 3);
    g.lineWidth = 5.0;
    g.strokeStyle = INK;
    g.lineCap = "round";
    g.stroke();
    g.lineWidth = 2.6;
    g.strokeStyle = i > 0 ? shadeCol : baseCol;
    g.stroke();
  }
  g.restore();
}

export function drawSittingBoy(
  p: Pen,
  view: BoyView,
  frame: number,
  rimCol: string,
  tintMode: "golden" | "dusk" | "starlight",
) {
  const g = p.g;
  const breath = Math.sin(frame * 0.055) * 3.4;
  const wind = frame * 0.085;
  const hairLift = Math.sin(wind * 0.9) * 3.0;
  const headNod = Math.sin(frame * 0.032) * 0.022;

  const sweaterBase = tintMode === "starlight" ? "#c2cbd9" : tintMode === "dusk" ? "#e4d2c7" : "#f0e3d0";
  const sweaterShade = tintMode === "starlight" ? "#7e8ca8" : tintMode === "dusk" ? "#9e859a" : "#baa196";
  const pantsBase = tintMode === "starlight" ? "#2e3d5e" : tintMode === "dusk" ? "#3b3a59" : "#404a63";
  const pantsShade = tintMode === "starlight" ? "#1c2640" : tintMode === "dusk" ? "#24223c" : "#272f45";
  const hairBase = tintMode === "starlight" ? "#1f2438" : "#291e26";
  const hairShade = "#14101a";
  const scarfBase = tintMode === "starlight" ? "#cc706a" : "#dd6d59";
  const scarfShade = tintMode === "starlight" ? "#8c424b" : "#9c423c";
  const skinBase = tintMode === "starlight" ? "#e2cdc0" : "#f7d1b2";
  const skinShade = tintMode === "starlight" ? "#a89393" : "#cc9f8b";

  // Ground contact shadow anchor beneath seated figure
  g.save();
  g.fillStyle = "rgba(14, 10, 24, 0.34)";
  g.beginPath();
  g.ellipse(278, 548, 120, 24, 0, 0, Math.PI * 2);
  g.fill();
  g.restore();

  // Trailing wind-blown scarf ribbons
  drawWindScarf(
    g,
    view === "profile" ? 248 : 302,
    316 + breath * 0.7,
    wind,
    view === "profile" ? -1 : 1,
    view === "profile" ? 112 : 114,
    scarfBase,
    scarfShade,
    rimCol,
  );
  drawWindScarf(
    g,
    view === "profile" ? 256 : 292,
    328 + breath * 0.7,
    wind - 0.85,
    view === "profile" ? -1 : 1,
    view === "profile" ? 78 : 80,
    scarfShade,
    "#6b2e35",
    rimCol,
  );

  if (view === "back34") {
    // --- BACK 3/4 VIEW: Soft, natural seated boy watching the sky ---
    // Boots peeking out at sides
    for (const [bx, by, rot] of [[200, 526, -0.22], [352, 528, 0.22]] as const) {
      const boot = () => g.ellipse(bx, by, 28, 17, rot, 0, Math.PI * 2);
      g.beginPath();
      boot();
      g.fillStyle = "#543c34";
      g.fill();
      strokePath(g, boot, 6.2);
    }

    // Seated pants / rounded bent-knee silhouette
    const pants = () => {
      g.moveTo(192, 518);
      g.quadraticCurveTo(176, 444, 214, 412);
      g.lineTo(340, 414);
      g.quadraticCurveTo(378, 448, 360, 520);
      g.quadraticCurveTo(276, 554, 192, 518);
      g.closePath();
    };
    g.beginPath();
    pants();
    g.fillStyle = pantsBase;
    g.fill();
    g.save();
    g.clip();
    g.fillStyle = pantsShade;
    g.beginPath();
    g.ellipse(308, 496, 118, 76, 0.18, 0, Math.PI * 2);
    g.fill();
    g.restore();
    strokePath(g, pants, 7.0);

    // Oversized soft knit sweater torso (rounded shoulders, cozy drape)
    const torso = () => {
      g.moveTo(198, 446 + breath * 0.4);
      g.quadraticCurveTo(182, 362 + breath, 218, 314 + breath);
      g.quadraticCurveTo(276, 290 + breath, 338, 316 + breath);
      g.quadraticCurveTo(370, 366 + breath, 354, 448 + breath * 0.4);
      g.quadraticCurveTo(276, 470 + breath * 0.3, 198, 446 + breath * 0.4);
      g.closePath();
    };
    g.beginPath();
    torso();
    g.fillStyle = sweaterBase;
    g.fill();
    g.save();
    g.clip();
    // Cel shadow crescent on right back
    g.fillStyle = sweaterShade;
    g.beginPath();
    g.moveTo(286, 280);
    g.quadraticCurveTo(332, 382, 224, 480);
    g.lineTo(420, 480);
    g.lineTo(420, 280);
    g.closePath();
    g.fill();
    // Warm sky rim along left shoulder curve
    g.beginPath();
    g.moveTo(194, 344 + breath);
    g.quadraticCurveTo(222, 304 + breath, 284, 298 + breath);
    g.strokeStyle = rimCol;
    g.lineWidth = 7.5;
    g.stroke();
    g.restore();
    strokePath(g, torso, 7.0);

    // Relaxed natural arms leaning gently beside hips on the grass
    const leftArm = () => {
      g.moveTo(212, 326 + breath);
      g.bezierCurveTo(180, 362 + breath * 0.6, 168, 444, 174, 512);
      g.quadraticCurveTo(188, 526, 204, 512);
      g.bezierCurveTo(202, 448, 210, 392 + breath * 0.5, 226, 368 + breath * 0.6);
      g.closePath();
    };
    g.beginPath();
    leftArm();
    g.fillStyle = sweaterBase;
    g.fill();
    strokePath(g, leftArm, 6.5);

    const rightArm = () => {
      g.moveTo(338, 328 + breath);
      g.bezierCurveTo(370, 366 + breath * 0.6, 384, 446, 378, 514);
      g.quadraticCurveTo(364, 528, 348, 514);
      g.bezierCurveTo(350, 450, 342, 394 + breath * 0.5, 326, 370 + breath * 0.6);
      g.closePath();
    };
    g.beginPath();
    rightArm();
    g.fillStyle = sweaterShade;
    g.fill();
    strokePath(g, rightArm, 6.5);

    // Soft small hands resting on mound
    for (const [hx, hy] of [[186, 520], [364, 522]] as const) {
      const hand = () => g.ellipse(hx, hy, 16, 12, 0, 0, Math.PI * 2);
      g.beginPath();
      hand();
      g.fillStyle = skinBase;
      g.fill();
      strokePath(g, hand, 5.2);
    }

    // Cozy scarf wrapped softly around neck
    const collar = () => g.ellipse(276, 314 + breath * 0.9, 60, 23, 0, 0, Math.PI * 2);
    g.beginPath();
    collar();
    g.fillStyle = scarfBase;
    g.fill();
    g.save();
    g.clip();
    g.fillStyle = scarfShade;
    g.fillRect(212, 317 + breath * 0.9, 134, 24);
    g.restore();
    strokePath(g, collar, 6.5);

    // Head tilted gently upward watching the sky (soft rounded storybook hair!)
    g.save();
    g.translate(274, 294 + breath * 0.95);
    g.rotate(-0.07 + headNod);

    // Subtle left ear sliver catching warm sky glow
    const ear = () => g.ellipse(-58, -50, 12, 16, -0.2, 0, Math.PI * 2);
    g.beginPath();
    ear();
    g.fillStyle = skinBase;
    g.fill();
    strokePath(g, ear, 5.0);

    // Soft tousled rounded hair silhouette (NO sharp triangles!)
    const hair = () => {
      g.moveTo(-64, -46);
      g.bezierCurveTo(-76, -92, -46, -138, 0, -140);
      g.bezierCurveTo(48, -142, 78, -96, 66, -46);
      g.bezierCurveTo(60, -14, 34, 2, 0, 4);
      g.bezierCurveTo(-34, 2, -58, -14, -64, -46);
      g.closePath();
    };
    g.beginPath();
    hair();
    g.fillStyle = hairBase;
    g.fill();
    g.save();
    g.clip();
    // Deep right shadow band
    g.fillStyle = hairShade;
    g.beginPath();
    g.arc(28, -52, 70, 0, Math.PI * 2);
    g.fill();
    // Delicate warm sky rim arc along crown & left edge
    g.beginPath();
    g.arc(-4, -72, 62, Math.PI * 0.94, Math.PI * 1.66);
    g.strokeStyle = rimCol;
    g.lineWidth = 8.5;
    g.lineCap = "round";
    g.stroke();
    g.restore();
    strokePath(g, hair, 6.8);

    // Gentle windswept curved lock on left side & crown
    const wisp = () => {
      g.moveTo(-54, -84);
      g.quadraticCurveTo(-74 - hairLift * 0.7, -92 + hairLift * 0.3, -82 - hairLift, -76 + hairLift * 0.5);
      g.quadraticCurveTo(-68, -72, -54, -68);
      g.closePath();
    };
    g.beginPath();
    wisp();
    g.fillStyle = hairBase;
    g.fill();
    strokePath(g, wisp, 4.6);

    const wispR = () => {
      g.moveTo(52, -96);
      g.quadraticCurveTo(72 + hairLift * 0.8, -104 - hairLift * 0.3, 78 + hairLift, -86 - hairLift * 0.3);
      g.quadraticCurveTo(64, -82, 52, -80);
      g.closePath();
    };
    g.beginPath();
    wispR();
    g.fillStyle = hairBase;
    g.fill();
    strokePath(g, wispR, 4.6);

    g.restore();
  } else {
    // --- PROFILE 3/4 VIEW: Facing right toward the glowing twilight horizon ---
    // Boots extending softly right
    const boot = () => g.ellipse(374, 524, 34, 18, 0.14, 0, Math.PI * 2);
    g.beginPath();
    boot();
    g.fillStyle = "#543c34";
    g.fill();
    strokePath(g, boot, 6.2);

    // Seated tucked-up legs facing right
    const legs = () => {
      g.moveTo(210, 520);
      g.quadraticCurveTo(222, 418, 286, 404);
      g.quadraticCurveTo(334, 396, 358, 434);
      g.quadraticCurveTo(378, 476, 372, 522);
      g.lineTo(210, 534);
      g.closePath();
    };
    g.beginPath();
    legs();
    g.fillStyle = pantsBase;
    g.fill();
    g.save();
    g.clip();
    g.fillStyle = pantsShade;
    g.fillRect(190, 480, 140, 80);
    g.beginPath();
    g.moveTo(276, 404);
    g.quadraticCurveTo(332, 398, 362, 444);
    g.strokeStyle = rimCol;
    g.lineWidth = 6.5;
    g.stroke();
    g.restore();
    strokePath(g, legs, 6.8);

    // Soft sweater torso leaning slightly back, chest open to twilight breeze
    const torso = () => {
      g.moveTo(208, 512);
      g.quadraticCurveTo(188, 400 + breath, 224, 316 + breath);
      g.quadraticCurveTo(266, 294 + breath, 306, 318 + breath);
      g.quadraticCurveTo(330, 386 + breath * 0.6, 318, 456);
      g.quadraticCurveTo(264, 496, 208, 512);
      g.closePath();
    };
    g.beginPath();
    torso();
    g.fillStyle = sweaterBase;
    g.fill();
    g.save();
    g.clip();
    g.fillStyle = sweaterShade;
    g.beginPath();
    g.moveTo(180, 290);
    g.lineTo(256, 290);
    g.quadraticCurveTo(244, 420, 266, 520);
    g.lineTo(180, 520);
    g.closePath();
    g.fill();
    g.beginPath();
    g.moveTo(298, 316 + breath);
    g.quadraticCurveTo(328, 386 + breath * 0.6, 316, 438);
    g.strokeStyle = rimCol;
    g.lineWidth = 7.5;
    g.stroke();
    g.restore();
    strokePath(g, torso, 6.8);

    // Arm hugging knee softly
    const arm = () => {
      g.moveTo(258, 344 + breath);
      g.quadraticCurveTo(296, 394 + breath * 0.6, 342, 418);
      g.quadraticCurveTo(352, 434, 336, 444);
      g.quadraticCurveTo(286, 426, 240, 378 + breath * 0.6);
      g.closePath();
    };
    g.beginPath();
    arm();
    g.fillStyle = sweaterBase;
    g.fill();
    strokePath(g, arm, 6.5);

    // Hand resting softly on knee
    const hand = () => g.ellipse(344, 432, 16, 12, 0.3, 0, Math.PI * 2);
    g.beginPath();
    hand();
    g.fillStyle = skinBase;
    g.fill();
    strokePath(g, hand, 5.2);

    // Scarf collar
    const collar = () => g.ellipse(274, 312 + breath * 0.9, 54, 22, -0.1, 0, Math.PI * 2);
    g.beginPath();
    collar();
    g.fillStyle = scarfBase;
    g.fill();
    strokePath(g, collar, 6.5);

    // Serene upward-tilted profile head
    g.save();
    g.translate(274, 294 + breath * 0.95);
    g.rotate(-0.22 + headNod);

    // Face
    const face = () => g.ellipse(8, -64, 54, 60, 0.05, 0, Math.PI * 2);
    g.beginPath();
    face();
    g.fillStyle = skinBase;
    g.fill();
    g.save();
    g.clip();
    g.fillStyle = skinShade;
    g.beginPath();
    g.ellipse(-18, -58, 52, 66, 0, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.arc(10, -64, 50, -0.55, 0.95);
    g.strokeStyle = rimCol;
    g.lineWidth = 6.5;
    g.stroke();
    g.restore();
    strokePath(g, face, 6.5);

    // Delicate nose bridge hint
    strokePath(
      g,
      () => {
        g.moveTo(57, -70);
        g.quadraticCurveTo(70, -62, 60, -52);
      },
      5.0,
    );

    // Peaceful softly closed eye & subtle fragile smile
    const eyesClosed = Math.sin(frame * 0.036) > 0.25 || (frame % 95 >= 88 && frame % 95 <= 94);
    if (eyesClosed) {
      strokePath(
        g,
        () => {
          g.moveTo(22, -68);
          g.quadraticCurveTo(34, -61, 46, -69);
        },
        4.4,
      );
    } else {
      g.fillStyle = INK;
      g.beginPath();
      g.ellipse(34, -71, 6.0, 7.2, -0.05, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = rimCol;
      g.beginPath();
      g.arc(36.5, -73.5, 2.1, 0, Math.PI * 2);
      g.fill();
      strokePath(
        g,
        () => {
          g.moveTo(21, -87);
          g.quadraticCurveTo(34, -91, 46, -85);
        },
        3.8,
      );
    }
    strokePath(
      g,
      () => {
        g.moveTo(35, -38);
        g.quadraticCurveTo(45, -34, 53, -40);
      },
      3.8,
    );

    // Soft rounded windswept hair (NO stray clip stroke!)
    const profHair = () => {
      g.moveTo(44, -108);
      g.bezierCurveTo(16, -142, -40, -124, -58, -80);
      g.bezierCurveTo(-72, -46, -54, -12, -24, -16);
      g.bezierCurveTo(-12, -22, -16, -60, 4, -84);
      g.quadraticCurveTo(22, -98, 44, -108);
      g.closePath();
    };
    g.beginPath();
    profHair();
    g.fillStyle = hairBase;
    g.fill();
    g.save();
    g.clip();
    g.beginPath();
    g.moveTo(44, -108);
    g.bezierCurveTo(14, -138, -38, -118, -56, -78);
    g.strokeStyle = rimCol;
    g.lineWidth = 8.0;
    g.stroke();
    g.restore();
    strokePath(g, profHair, 6.4);

    // Front windswept fringe tuft
    const fringe = () => {
      g.moveTo(28, -114);
      g.quadraticCurveTo(56 + hairLift * 0.5, -122 - hairLift * 0.2, 66 + hairLift * 0.8, -104);
      g.quadraticCurveTo(50, -104, 34, -96);
      g.closePath();
    };
    g.beginPath();
    fringe();
    g.fillStyle = hairBase;
    g.fill();
    strokePath(g, fringe, 4.8);

    g.restore();
  }
}
