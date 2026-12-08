// usage: node scripts/render.mjs <out.mp4> [scale=1] [dpr] [frames a-b] [every n] [concurrency]
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import path from "node:path";
const [out, scale = "1", dpr = "", range = "", every = "1", conc = "2"] = process.argv.slice(2);
const browserExecutable = process.env.CHROME || "/opt/pw-browsers/chromium";
const chromiumOptions = { gl: process.env.GL || "swangle" };
const inputProps = dpr ? { post: { dpr: Number(dpr) } } : {};
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public") });
const composition = await selectComposition({ serveUrl, id: "MolassesShort", browserExecutable, chromiumOptions, inputProps });
const frameRange = range ? range.split("-").map(Number) : null;
let last = 0;
const t0 = Date.now();
await renderMedia({ composition, serveUrl, codec: "h264", outputLocation: out, scale: Number(scale), crf: 16, inputProps,
  browserExecutable, chromiumOptions, concurrency: Number(conc), frameRange, everyNthFrame: Number(every), timeoutInMilliseconds: 300000,
  muted: true,
  onProgress: ({ renderedFrames }) => { if (renderedFrames - last >= 30) { last = renderedFrames; console.log("frames", renderedFrames, ((Date.now() - t0) / 1000).toFixed(0) + "s"); } } });
console.log("done", out, ((Date.now() - t0) / 1000).toFixed(0) + "s");
