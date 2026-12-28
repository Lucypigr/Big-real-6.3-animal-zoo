import { chromium } from "playwright";
import fs from "node:fs";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: [
    "--no-sandbox",
    "--enable-unsafe-swiftshader",
    "--disable-dev-shm-usage",
  ],
});
const page = await browser.newPage({
  viewport: { width: 800, height: 500 },
  hasTouch: true,
});
page.on("console", (m) => {
  if (m.type() !== "warning") console.log(m.text().slice(0, 250));
});
page.on("pageerror", (e) => console.error(e.message));
const start = Date.now();
await page.goto("http://localhost:4173/?lab" + (process.env.GPU ? "" : "&gl2"));
await page.waitForFunction(() => window.lab?.frames.length > 3, null, {
  timeout: 90000,
});
console.log("4 frames wall ms", Date.now() - start);
await page.evaluate(() => {
  lab.frames.length = 0;
  lab.initialCalls = lab.v.engine._drawCalls?.current;
});
await page.waitForTimeout(Number(process.env.DURATION || 60000));
const result = await page.evaluate(() => {
  const f = lab.frames.slice().sort((a, b) => a - b),
    e = lab.v.engine;
  return {
    api: e.name,
    adapter: e.getGlInfo?.().renderer,
    n: f.length,
    fps: (f.length * 1000) / f.reduce((a, b) => a + b, 0),
    p95: f[Math.floor(f.length * 0.95)],
    heap: performance.memory?.usedJSHeapSize,
    tri: lab.v.scene.getActiveIndices() / 3,
    meanDraws: (e._drawCalls?.current - lab.initialCalls) / f.length,
    sim: lab.world().time,
  };
});
console.log(JSON.stringify(result));
await browser.close();
