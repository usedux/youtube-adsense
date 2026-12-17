import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { chromium } from "playwright";

const SRC = process.argv[2];
if (!SRC) throw new Error("usage: node tools/render-logo-intro.mjs <anti-brandbook>/anti_sign_intro/index.html");
const here = new URL("..", import.meta.url).pathname;
const tmp = `${here}capture/logo-frames/`;
rmSync(tmp, { recursive: true, force: true });
mkdirSync(tmp, { recursive: true });

const browser = await chromium.launch({ headless: true, channel: "chromium" });
const page = await browser.newPage({ viewport: { width: 1400, height: 1500 } });
await page.goto(`file://${SRC}?capture=1&q=hi`);
await page.waitForFunction(() => typeof window.renderFrame === "function");
const n = await page.evaluate(() => { window.pause(); return window.P.n; });
for (let i = 0; i < n; i++) {
  const url = await page.evaluate((i) => { window.renderFrame(i); return document.getElementById("stage").toDataURL("image/png"); }, i);
  writeFileSync(`${tmp}${String(i).padStart(4, "0")}.png`, Buffer.from(url.split(",")[1], "base64"));
}
await browser.close();
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", "60", "-i", `${tmp}%04d.png`, "-c:v", "libx264", "-preset", "slow", "-crf", "14", "-pix_fmt", "yuv420p", `${here}assets/brand/anti-logo-intro.mp4`]);
rmSync(tmp, { recursive: true, force: true });
console.log(`${n} frames → assets/brand/anti-logo-intro.mp4`);
