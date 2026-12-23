import React from "react";
import { AbsoluteFill } from "remotion";
import { CAPTION_CHUNKS } from "./captionsData";
import { clamp01, easeOut3 } from "./story";

export const Captions: React.FC<{ frame: number }> = ({ frame }) => {
  const chunk = CAPTION_CHUNKS.find((c) => frame >= c.a && frame < c.b);
  if (!chunk) return null;

  const enter = easeOut3(clamp01((frame - chunk.a) / 4));
  const exit = clamp01((chunk.b - frame) / 3);
  const alpha = Math.min(enter, exit);
  const scale = 0.90 + 0.10 * enter;
  const shiftY = (1 - enter) * 10;

  return (
    <AbsoluteFill
      style={{
        pointerEvents: "none",
        justifyContent: "flex-end",
        alignItems: "center",
        paddingBottom: 270,
        paddingLeft: 76,
        paddingRight: 76,
      }}
    >
      <div
        style={{
          opacity: alpha,
          transform: `translateY(${shiftY.toFixed(2)}px) scale(${scale.toFixed(4)})`,
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          alignItems: "baseline",
          gap: "14px 16px",
          maxWidth: 920,
          textAlign: "center",
          lineHeight: 1.18,
        }}
      >
        {chunk.words.map((w, i) => {
          const spoken = frame >= w.a;
          const active = frame >= w.a && frame <= w.b;
          const wordCol = w.accent
            ? "#ffd873"
            : active
              ? "#fff5c8"
              : spoken
                ? "#ffffff"
                : "#ede8df";
          const wPop = active ? 1.05 : 1.0;

          return (
            <span
              key={i}
              style={{
                display: "inline-block",
                fontFamily: '"Arial Black", "Montserrat", "Segoe UI", system-ui, sans-serif',
                fontWeight: 900,
                fontSize: 66,
                letterSpacing: "-0.015em",
                color: wordCol,
                WebkitTextStroke: "11px #241726",
                paintOrder: "stroke fill",
                textShadow: "0 5px 0 #241726, 0 10px 22px rgba(20, 14, 28, 0.55)",
                transform: `scale(${wPop})`,
              }}
            >
              {w.text}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
