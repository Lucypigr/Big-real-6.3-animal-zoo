import { chromium } from "playwright";
import { demo, tick, N } from "../src/world.ts";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(85000);
  await p.goto(process.env.URL + "/?gl2&lab");
  await p.waitForFunction(() => window.lab?.frames.length > 4);
  await p.tap("#pause");
  const w = demo("異齒龍");
  w.animals.length = 1;
  for (const t of w.land) if (t.type === "池塘") t.type = "草地";
  w.land[w.animals[0].p + N].type = "池塘";
  for (let i = 0; i < 16; i++) tick(w);
  assert.equal(w.animals[0].action, "飲水");
  await p.evaluate((w) => {
    const v = lab.v;
    Object.assign(lab.world(), w);
    v.reset();
  }, w);
  await p.tap("#track");
  await p.waitForFunction(() =>
    lab.v.scene.transformNodes.some(
      (m) => m.name === "actor" && m.metadata.id === 1 && m.metadata.lod === "",
    ),
  );
  const counts = await p.evaluate(() => {
    const v = lab.v;
    v.engine.stopRenderLoop();
    const m = v.scene.getMeshByName("marsh"),
      counts = [m.getTotalIndices()];
    v.cam.radius = 3.68;
    for (const angle of [0.09, 1.08, 1.9, 2.8, 3.8, 4.9, 5.7, 0.09]) {
      v.cam.alpha = angle;
      v.cam.beta = 1.43;
      v.engine.beginFrame();
      v.draw(0, 0);
      v.engine.endFrame();
      counts.push(m.subMeshes[0].indexCount);
    }
    return counts;
  });
  console.log(counts);
  await p.screenshot({ path: "/tmp/track19.jpg" });
  await p.tap("#home");
  const restored = await p.evaluate(() => {
    const v = lab.v;
    v.engine.beginFrame();
    v.draw(0, 0);
    v.engine.endFrame();
    return v.scene.getMeshByName("marsh").subMeshes[0].indexCount;
  });
  console.log(restored);
  assert.equal(restored, counts[0]);
  assert.ok(Math.min(...counts) > 0 && Math.min(...counts) < counts[0]);
  assert.equal(counts[1], counts.at(-1));
  assert.deepEqual(await p.evaluate(() => lab.world()), w);
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
