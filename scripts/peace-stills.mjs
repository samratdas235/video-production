// Render preview stills for PeaceShort on Linux using Remotion's bundled headless browser + SwiftShader WebGL
import fs from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";

const outDir = path.resolve("out/peace");
fs.mkdirSync(outDir, { recursive: true });
const frames = (process.argv[2] || "0,75,185,295,365,425").split(",").map(Number);
const scale = Number(process.argv[3] || "0.5");

const serveUrl = await bundle({
  entryPoint: path.resolve("src/index.ts"),
  publicDir: path.resolve("public"),
});
const chromiumOptions = { gl: "angle" };
const composition = await selectComposition({
  serveUrl,
  id: "PeaceShort",
  chromiumOptions,
});
const onBrowserLog = (l) => {
  if (l.type === "error") console.log("[error]", l.text.slice(0, 300));
};
for (const f of frames) {
  const t0 = Date.now();
  const output = path.join(outDir, `still_${f}.jpg`);
  await renderStill({
    composition,
    serveUrl,
    frame: f,
    output,
    imageFormat: "jpeg",
    jpegQuality: 88,
    scale,
    chromiumOptions,
    timeoutInMilliseconds: 180000,
    onBrowserLog,
  });
  console.log("still", f, "->", output, ((Date.now() - t0) / 1000).toFixed(1) + "s");
}
