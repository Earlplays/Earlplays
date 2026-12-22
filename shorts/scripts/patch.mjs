// Re-render listed frames as PNG stills (resume-safe). usage: node scripts/patch.mjs <compId> <outDir> <frames.json>
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition, openBrowser } from "@remotion/renderer";
import fs from "node:fs";
import path from "node:path";
const [id, dir, list] = process.argv.slice(2);
const frames = JSON.parse(fs.readFileSync(list, "utf8"));
fs.mkdirSync(dir, { recursive: true });
const browserExecutable = "/opt/pw-browsers/chromium";
const chromiumOptions = { gl: process.env.GL || "swangle" };
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public") });
const puppeteerInstance = await openBrowser("chrome", { browserExecutable, chromiumOptions });
const composition = await selectComposition({ serveUrl, id, puppeteerInstance });
for (const f of frames) {
  const out = path.join(dir, `f${String(f).padStart(4, "0")}.png`);
  if (fs.existsSync(out)) continue;
  const t0 = Date.now();
  await renderStill({ composition, serveUrl, frame: f, output: out + ".tmp.png", imageFormat: "png", scale: 1, puppeteerInstance, timeoutInMilliseconds: 600000 });
  fs.renameSync(out + ".tmp.png", out);
  console.log("still", f, ((Date.now() - t0) / 1000).toFixed(1) + "s");
}
await puppeteerInstance.close({ silent: true });
console.log("done");
