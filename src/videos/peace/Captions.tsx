import React from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { CAPTION_CHUNKS } from "./captionsData";
import { clamp01, easeOut3 } from "./story";

export const Captions: React.FC<{ frame: number }> = ({ frame }) => {
  const { width } = useVideoConfig();
  const s = width / 1080;
  const chunk = CAPTION_CHUNKS.find((c) => frame >= c.a && frame < c.b);
  if (!chunk) return null;

  const enter = easeOut3(clamp01((frame - chunk.a) / 10));
  const exit = clamp01((chunk.b - frame) / 12);
  const alpha = Math.min(enter, exit);
  const shiftY = (1 - enter) * 14 * s;

  return (
    <AbsoluteFill
      style={{
        pointerEvents: "none",
        justifyContent: "flex-end",
        alignItems: "center",
        paddingBottom: 255 * s,
        paddingLeft: 88 * s,
        paddingRight: 88 * s,
      }}
    >
      <div
        style={{
          opacity: alpha,
          transform: `translateY(${shiftY.toFixed(2)}px)`,
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          alignItems: "baseline",
          gap: `${Math.round(10 * s)}px ${Math.round(14 * s)}px`,
          maxWidth: 860 * s,
          textAlign: "center",
          lineHeight: 1.38,
        }}
      >
        {chunk.words.map((w, i) => {
          const spoken = frame >= w.a;
          const active = frame >= w.a && frame <= w.b;
          const wFade = clamp01((frame - (w.a - 4)) / 8);
          const color = w.accent
            ? "#ffe2a6"
            : active
              ? "#fff9ec"
              : spoken
                ? "rgba(255, 250, 240, 0.96)"
                : "rgba(244, 238, 228, 0.68)";

          return (
            <span
              key={i}
              style={{
                display: "inline-block",
                fontFamily: '"Georgia", "DejaVu Serif", "Times New Roman", serif',
                fontStyle: w.accent ? "italic" : "normal",
                fontWeight: w.accent ? 600 : 400,
                fontSize: (w.accent ? 54 : 50) * s,
                letterSpacing: "0.015em",
                color,
                opacity: 0.72 + 0.28 * wFade,
                textShadow: w.accent
                  ? "0 2px 14px rgba(255, 200, 118, 0.52), 0 2px 10px rgba(10, 8, 22, 0.95)"
                  : "0 2px 12px rgba(10, 8, 22, 0.95), 0 1px 3px rgba(10, 8, 22, 0.98)",
                transition: "none",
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
