// Minimalist, fragile editorial serif captions scaled cleanly for 720x1280 vertical output.
import React from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { CAPTION_CHUNKS } from "./captionsData";
import { clamp01, easeOut3 } from "./story";

export const Captions: React.FC<{ frame: number }> = ({ frame }) => {
  const { width } = useVideoConfig();
  const s = width / 1080;
  const chunk = CAPTION_CHUNKS.find((c) => frame >= c.a && frame < c.b);
  if (!chunk) return null;

  const enter = easeOut3(clamp01((frame - chunk.a) / 14));
  const exit = clamp01((chunk.b - frame) / 16);
  const alpha = Math.min(enter, exit);
  const shiftY = (1 - enter) * 14 * s;

  return (
    <AbsoluteFill
      style={{
        pointerEvents: "none",
        justifyContent: "flex-end",
        alignItems: "center",
        paddingBottom: 176 * s,
        paddingLeft: 90 * s,
        paddingRight: 90 * s,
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
          gap: `${Math.round(8 * s)}px ${Math.round(14 * s)}px`,
          maxWidth: 880 * s,
          textAlign: "center",
          lineHeight: 1.42,
        }}
      >
        {chunk.words.map((w, i) => {
          const spoken = frame >= w.a;
          const active = frame >= w.a && frame <= w.b;
          const wFade = clamp01((frame - (w.a - 5)) / 10);
          const color = w.accent
            ? "#ffe2b0"
            : active
              ? "#fffaf0"
              : spoken
                ? "rgba(255, 250, 242, 0.96)"
                : "rgba(238, 232, 228, 0.66)";

          return (
            <span
              key={i}
              style={{
                display: "inline-block",
                fontFamily: '"Georgia", "DejaVu Serif", "Times New Roman", serif',
                fontStyle: w.accent ? "italic" : "normal",
                fontWeight: w.accent ? 600 : 400,
                fontSize: (w.accent ? 54 : 49) * s,
                letterSpacing: "0.02em",
                color,
                opacity: 0.72 + 0.28 * wFade,
                textShadow: w.accent
                  ? "0 2px 16px rgba(255, 206, 138, 0.56), 0 2px 10px rgba(8, 6, 20, 0.94)"
                  : "0 2px 12px rgba(8, 6, 20, 0.94), 0 1px 4px rgba(8, 6, 20, 0.98)",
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
