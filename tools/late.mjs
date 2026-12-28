import { chromium } from "playwright";
import assert from "node:assert/strict";
import { demo, tick } from "../src/world.ts";
const track = !!process.env.TRACK;
const from = track ? 20 : 8400,
  to = track ? 320 : 9000;
const w = demo();
while (w.time < from) tick(w);
const end = structuredClone(w);
while (end.time < to) tick(end);
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const order =
    track && process.env.LIGHT
      ? ["OLD", "NEW", "LIGHT", "LIGHT", "NEW", "OLD"]
      : ["OLD", "NEW", "NEW", "OLD"];
  for (const tag of order) {
    const page = await b.newPage({
      viewport: { width: 800, height: 500 },
      hasTouch: true,
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(process.env[tag] + "/?lab&gl2");
    await page.waitForFunction(() => window.lab?.frames.length > 5);
    await page.tap("#pause");
    await page.evaluate((w) => {
      Object.assign(lab.world(), w);
      lab.v.reset();
    }, w);
    if (tag === "LIGHT") {
      for (const name of ["營運", "輕量"])
        await page.getByRole("button", { name, exact: true }).tap();
      assert.equal(await page.evaluate(() => lab.v.setting), 3);
    }
    if (track) {
      await page.tap("#track");
      await page.waitForFunction(() =>
        lab.v.scene.transformNodes.some(
          (n) =>
            n.name === "actor" &&
            n.metadata.id === 1 &&
            n.metadata.lod === "-mid",
        ),
      );
    }
    await page.waitForTimeout(2500);
    await page.tap("#pause");
    await page.evaluate(() => (lab.frames.length = 0));
    await page.waitForFunction((target) => lab.world().time >= target, to, {
      timeout: 110000,
    });
    const stats = await page.evaluate(() => {
      const f = lab.frames.slice().sort((a, b) => a - b),
        w = lab.world();
      return {
        n: f.length,
        width: lab.v.engine.getRenderWidth(),
        height: lab.v.engine.getRenderHeight(),
        fps: (f.length * 1000) / f.reduce((a, b) => a + b, 0),
        p95: f[Math.floor(f.length * 0.95)],
        tick: w.time,
        sales: w.sales,
        views: w.views,
        cash: w.cash,
        cache: lab.v.cache.stats,
      };
    });
    console.log(JSON.stringify({ tag, ...stats }));
    assert.deepEqual(errors, []);
    assert.ok(stats.tick < to + 10);
    const ref = structuredClone(end);
    while (ref.time < stats.tick) tick(ref);
    for (const k of ["sales", "views", "cash"]) assert.equal(stats[k], ref[k]);
    await page.close();
  }
} finally {
  await b.close();
}
