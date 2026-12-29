import { chromium } from "playwright";
import assert from "node:assert/strict";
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
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
if (process.env.PARK) {
  const fs = await import("node:fs");
  const world = JSON.parse(fs.readFileSync(process.env.PARK, "utf8"));
  await page.addInitScript((world) => {
    localStorage.setItem(
      "biosphere.1.自動",
      JSON.stringify({ world, date: "2026-12-30" }),
    );
  }, world);
}
const start = Date.now();
await page.goto(
  (process.env.URL || "http://localhost:4173") +
    "/?lab" +
    (process.env.GPU ? "" : "&gl2"),
);
await page.waitForFunction(() => window.lab?.frames.length > 3, null, {
  timeout: 90000,
});
console.log("4 frames wall ms", Date.now() - start);
if (process.env.PARK) {
  const tap = (name) => page.getByRole("button", { name, exact: true }).tap();
  await tap("暫停");
  await tap("全園");
  await page.waitForFunction(() => lab.v.scene.isReady(), null, {
    timeout: 90000,
  });
  const park = await page.evaluate(() => {
    const w = lab.world();
    return {
      animals: w.animals.length,
      guests: w.guests.length,
      time: w.time,
      seed: w.seed,
    };
  });
  console.log("park", JSON.stringify(park));
  assert.equal(park.animals, 20);
  assert.ok(park.guests >= 100);
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
  await tap("繼續");
}
if (process.env.ESTATE) {
  page.on("dialog", (d) => d.accept());
  const tap = (name) => page.getByRole("button", { name, exact: true }).tap();
  await tap("暫停");
  await tap("存檔");
  await tap("八景園");
  await tap("全園");
  await page.waitForFunction(
    () =>
      lab.v.scene.isReady() &&
      lab.world().animals.length === 9 &&
      lab
        .world()
        .animals.every((a) =>
          lab.v.scene.transformNodes.some(
            (m) =>
              m.name === "actor" &&
              m.metadata.id === a.id &&
              m.getChildMeshes().some((c) => c.skeleton),
          ),
        ),
    null,
    { timeout: 90000 },
  );
  console.log(
    "estate",
    await page.evaluate(() => [
      lab.world().time,
      lab.world().seed,
      lab.world().animals.length,
      lab.world().guests.length,
    ]),
  );
  await tap("繼續");
}
const subject = process.env.FISH || process.env.BIRD || process.env.LAND;
if (subject) {
  page.on("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "存檔", exact: true }).tap();
  await page
    .getByRole("button", {
      name:
        subject === "普氏野馬"
          ? "草原試養園"
          : subject + (process.env.FISH ? "池" : "園"),
      exact: true,
    })
    .tap();
  assert.equal(
    await page.evaluate(() => lab.world().animals[0].species),
    subject,
  );
}
if (process.env.TRACK) await page.locator("#track").tap();
if (subject && process.env.TRACK)
  await page.waitForFunction(() =>
    lab.v.scene.transformNodes.some(
      (m) => m.name === "actor" && m.metadata.id === 1 && m.metadata.lod === "",
    ),
  );
await page.evaluate(() => {
  lab.frames.length = 0;
  lab.initialCalls = lab.v.engine._drawCalls?.current;
});
const startTest = Date.now();
const duration = Number(process.env.DURATION || 60000);
let idx = 0;
for (let elapsed = 0; elapsed < duration; elapsed += 60000) {
  await page.waitForTimeout(
    Math.max(0, startTest + Math.min(duration, elapsed + 60000) - Date.now()),
  );
  const sample = await page.evaluate((from) => {
    const f = lab.frames.slice(from).sort((a, b) => a - b),
      w = lab.world();
    return {
      count: f.length,
      ms: f.reduce((a, b) => a + b, 0),
      p95: f[Math.floor(f.length * 0.95)],
      heap: performance.memory?.usedJSHeapSize,
      tick: w.time,
      draws: lab.v.engine._drawCalls.current - lab.initialCalls,
      tri: lab.v.scene.getActiveIndices() / 3,
      guests: w.guests.length,
      sales: w.sales,
      views: w.views,
      cash: w.cash,
    };
  }, idx);
  idx += sample.count;
  console.log("interval", JSON.stringify(sample));
}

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
    cache: lab.v.cache?.stats,
  };
});
console.log(JSON.stringify(result));
if (process.env.RETAIN) {
  const session = await page.context().newCDPSession(page);
  const before = await session.send("Runtime.getHeapUsage");
  await session.send("HeapProfiler.collectGarbage");
  const after = await session.send("Runtime.getHeapUsage");
  const fs = await import("node:fs");
  fs.writeFileSync(process.env.RETAIN, JSON.stringify({ before, after }));
}
await browser.close();
assert.deepEqual(errors, []);
assert.ok(result.n > 0 && result.n < 60000);
