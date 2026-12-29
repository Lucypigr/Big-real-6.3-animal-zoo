// Four organic loads from one economy. No synthetic crowd clones or funds.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fresh, hire, tick } from "../src/world.ts";
import { phases, expand } from "../src/blueprint.ts";
import { decode } from "../src/archive.ts";
const out = process.env.OUT || "/tmp/stages49";
fs.mkdirSync(out, { recursive: true });
let w = fresh();
const parks = [];
for (const phase of phases) {
  while (w.cash < phase.cost + 400 && w.time < 30000) tick(w);
  const r = expand(w, phase.index, false);
  assert.ok(r.world, r.error);
  w = r.world;
  if (!phase.index) {
    hire(w, true);
    w.open = true;
  }
  w.pricing.fee = phase.index < 2 ? 35 : 45;
  for (let k = 0; k < 900; k++) tick(w);
  const save = JSON.stringify({ world: w, date: "2026-12-29" });
  assert.deepEqual(decode(save).world, w);
  assert.ok(
    w.views > 0 && w.sales > 0 && w.animals.every((a) => a.health > 90),
  );
  parks.push(structuredClone(w));
}
if (process.env.DRY) {
  console.log(
    parks.map((w) => [
      w.time,
      w.animals.length,
      w.guests.length,
      w.sales,
      w.views,
    ]),
  );
  process.exit(0);
}
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: [
    "--no-sandbox",
    "--enable-unsafe-swiftshader",
    "--enable-precise-memory-info",
  ],
});
try {
  const p = await b.newPage({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
  });
  p.setDefaultTimeout(120000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  const tap = (name) => p.getByRole("button", { name, exact: true }).tap();
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(
    () => window.lab?.frames.length > 2 && lab.v.scene.isReady(),
  );
  const report = {
    browser: b.version(),
    loadMs: await p.evaluate(() => performance.now()),
    stages: [],
  };
  await tap("暫停");
  for (const world of parks) {
    await tap("存檔");
    const chooser = p.waitForEvent("filechooser");
    await tap("匯入");
    await (
      await chooser
    ).setFiles({
      name: "stage.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify({ date: "2026-12-29", world })),
    });
    await p.waitForFunction(
      (t) => lab.world().time === t && lab.v.scene.isReady(),
      world.time,
    );
    assert.deepEqual(await p.evaluate(() => lab.world()), world);
    await tap("全園");
    await tap("繼續");
    const result = await p.evaluate(async () => {
      const { engine, scene } = lab.v;
      const w = lab.world();
      lab.frames.length = 0;
      while (lab.frames.length < 6) await new Promise(requestAnimationFrame);
      const start = w.time;
      lab.frames.length = 0;
      const draws = [];
      let count = 0;
      const before = scene.onBeforeRenderObservable.add(() => {
        count = engine._drawCalls.current;
      });
      const after = scene.onAfterRenderObservable.add(() => {
        draws.push(engine._drawCalls.current - count);
      });
      while (lab.frames.length < 30) await new Promise(requestAnimationFrame);
      scene.onBeforeRenderObservable.remove(before);
      scene.onAfterRenderObservable.remove(after);
      const times = lab.frames.slice().sort((a, b) => a - b);
      return {
        seed: w.seed,
        start,
        ticks: w.time - start,
        size: [engine.getRenderWidth(), engine.getRenderHeight()],
        animals: w.animals.length,
        guests: w.guests.length,
        views: w.views,
        sales: w.sales,
        heap: performance.memory?.usedJSHeapSize,
        tri: scene.getActiveIndices() / 3,
        draws: draws.reduce((a, b) => a + b, 0) / draws.length,
        fps: (1e3 * times.length) / times.reduce((a, b) => a + b, 0),
        p95: times[Math.ceil(times.length * 0.95) - 1],
        times,
      };
    });
    assert.ok(result.ticks > 0 && result.draws > 0 && result.tri > 0);
    console.log(result.animals, result.guests, result.fps, result.p95);
    await tap("暫停");
    report.stages.push({ savedTick: world.time, ...result });
    fs.writeFileSync(
      out + "/report.json",
      JSON.stringify(report, null, 2) + "\n",
    );
    await p.screenshot({ path: out + "/" + world.animals.length + ".jpg" });
    if (world === parks.at(-1)) {
      await p.setViewportSize({ width: 390, height: 844 });
      await p.waitForFunction(
        () =>
          lab.v.engine.getRenderHeight() > lab.v.engine.getRenderWidth() &&
          lab.v.cam.radius === 76,
      );
      await p.screenshot({ path: out + "/portrait.jpg" });
      await tap("放大");
      const zoom = await p.evaluate(() => lab.v.cam.radius);
      assert.ok(zoom < 76);
      await p.setViewportSize({ width: 844, height: 390 });
      await p.waitForFunction(
        () => lab.v.engine.getRenderHeight() < lab.v.engine.getRenderWidth(),
      );
      assert.equal(await p.evaluate(() => lab.v.cam.radius), zoom);
      await tap("全園");
      await p.waitForFunction(
        (r) => Math.abs(lab.v.cam.radius - r) > 0.1,
        zoom,
      );
    }
    assert.deepEqual(errors, []);
  }
} finally {
  await b.close();
}
