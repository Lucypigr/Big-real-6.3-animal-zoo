// Replay a respiratory cycle from each demonstration pond at natural rest.
// Leave the zoom and tracking anchor at the player's head-camera settings.
import { chromium } from "playwright";
import { demo, tick, catalog } from "../src/world.ts";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT || "/tmp/gills";
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(90000);
  await p.goto((process.env.URL ?? "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 3);
  const tap = (name) => p.getByRole("button", { name, exact: true }).tap();
  await tap("暫停");
  const report = [];
  for (const [name, c] of Object.entries(catalog)) {
    if (c.domain !== "水生") continue;
    const w = demo(name),
      a = w.animals[0];
    while (w.time < 3000 && !(a.action === "休息" && a.timer === 46)) tick(w);
    assert.equal(a.timer, 46, name);
    await p.evaluate((w) => {
      Object.assign(lab.world(), w);
      lab.v.reset();
    }, w);
    await tap("營運");
    await tap("動物清單");
    await tap(name + " 1");
    await tap("頭部特寫");
    await p.waitForFunction(
      () =>
        lab.v.scene.isReady() &&
        lab.v.scene.transformNodes.some(
          (m) =>
            m.name === "actor" && m.metadata.id === 1 && m.metadata.lod === "",
        ),
    );
    const rows = [];
    for (let i = 0; i <= 24; i++) {
      if (i) tick(w);
      if (i % 6) continue;
      const data = await p.evaluate((w) => {
        const { v } = lab;
        Object.assign(lab.world(), w);
        v.draw(0, 0);
        const mesh = v.scene.transformNodes
          .find((m) => m.name === "actor" && m.metadata.id === 1)
          .getChildMeshes()
          .find((m) => m.skeleton);
        const rotation = (key) =>
          mesh.skeleton.bones
            .find((b) => b.name === key)
            .getTransformNode()
            .rotationQuaternion.asArray();
        return {
          tick: w.time,
          jaw: rotation("jaw"),
          left: rotation("operculum1"),
          right: rotation("operculum-1"),
        };
      }, w);
      rows.push(data);
      await p.screenshot({ path: out + "/" + c.asset + i + ".jpg" });
    }
    assert.deepEqual(await p.evaluate(() => lab.world()), w);
    for (const key of ["left", "right", "jaw"]) {
      const delta = (i, j) =>
        Math.hypot(...rows[i][key].map((x, k) => x - rows[j][key][k]));
      assert.ok(delta(0, key === "jaw" ? 1 : 2) > 0.02, name + " " + key);
      assert.ok(delta(0, 4) < 0.014, name + " cycle " + key);
    }
    report.push({ name, rows });
    console.log(name, rows[0].tick);
  }
  assert.deepEqual(errors, []);
  fs.writeFileSync(out + "/gills.json", JSON.stringify(report, null, 2) + "\n");
} finally {
  await b.close();
}
