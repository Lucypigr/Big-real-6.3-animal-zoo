import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tick } from "../src/world.ts";
import { soil } from "../src/terrain.ts";
import profiles from "../src/raptors.json" with { type: "json" };
const out = process.env.OUT;
fs.mkdirSync(out, { recursive: true });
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
  p.on("dialog", (d) => d.accept());
  p.setDefaultTimeout(80000);
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 3);
  const tap = (name) => p.getByRole("button", { name, exact: true }).tap();
  await tap("暫停");
  for (const [species, c] of Object.entries(profiles)) {
    await tap("存檔");
    await tap(species + "園");
    await tap("地景");
    await tap("升高 $10");
    const [x, y] = await p.evaluate(() => {
      const v = lab.v,
        q = v.position(83);
      const r = q.constructor.Project(
        q,
        v.cam.getWorldMatrix().constructor.Identity(),
        v.scene.getTransformMatrix(),
        v.cam.viewport.toGlobal(innerWidth, innerHeight),
      );
      return [r.x, r.y];
    });
    await p.touchscreen.tap(x, y);
    const w = await p.evaluate(() => lab.world());
    assert.equal(w.land[83].h, 1, species);
    await tap("追蹤");
    await p.waitForFunction(
      () =>
        lab.v.scene.isReady() &&
        lab.v.scene.transformNodes.some(
          (n) =>
            n.name === "actor" && n.metadata.id === 1 && n.metadata.lod === "",
        ),
    );
    const states = [];
    const a = w.animals[0];
    const times = [0, 0.16, 0.32, 0.5, 0.67, 0.77, 0.92, 1];
    while (w.time < 155 && states.length < times.length) {
      tick(w);
      if (!a.passage && a.p !== 81) continue;
      if (a.passage) assert.equal(a.passage.crest, 1);
      const t = (84 - a.p + a.t) / 3;
      if (t >= times[states.length]) states.push(structuredClone(w));
    }
    assert.equal(states.length, times.length);
    const rows = await p.evaluate((states) => {
      const v = lab.v;
      const results = [];
      for (const w of states) {
        Object.assign(lab.world(), w);
        v.cam.alpha = -1.28;
        v.cam.beta = 1.23;
        v.cam.radius = w.animals[0].passage?.crossed === 1 ? 3.62 : 4.85;
        v.engine.beginFrame();
        v.draw(0, 0);
        v.engine.endFrame();
        const root = v.scene.transformNodes.find(
          (n) => n.name === "actor" && n.metadata.id === 1,
        );
        const parts = root.getChildMeshes();
        const shadow = parts.find((n) => n.name === "contact"),
          body = parts.find((n) => n.skeleton);
        const mat = body.getWorldMatrix().m,
          xyz = body.getPositionData(true, true);
        let low = Infinity;
        for (let i = 0; i < xyz.length; i += 3)
          low = Math.min(
            low,
            mat[1] * xyz[i] +
              mat[5] * xyz[i + 1] +
              mat[9] * xyz[i + 2] +
              mat[13],
          );
        const points = [],
          m = shadow.getWorldMatrix().m,
          g = shadow.getVerticesData("position");
        for (let i = 0; i < g.length; i += 3)
          points.push(
            [0, 1, 2].map(
              (k) =>
                m[k] * g[i] +
                m[k + 4] * g[i + 1] +
                m[k + 8] * g[i + 2] +
                m[k + 12],
            ),
          );
        results.push({
          lod: root.metadata.lod,
          y: root.position.y,
          low,
          points,
          image: v.engine
            .getRenderingCanvas()
            .toDataURL("image/jpeg", 0.95)
            .split(",")[1],
        });
      }
      return results;
    }, states);
    fs.writeFileSync(
      out + "/" + c.asset + ".json",
      JSON.stringify({
        land: w.land.map((c) => c.h),
        rows: rows.map(({ image, ...r }) => r),
      }),
    );
    for (const [i, r] of rows.entries()) {
      const gap = Math.max(
        ...r.points.map(([x, y, z]) =>
          Math.abs(y - soil(w.land, x, z) - 0.018),
        ),
      );
      console.log(species, i, r.lod, r.y, r.low, gap);
      fs.writeFileSync(
        out + "/" + c.asset + i + ".jpg",
        Buffer.from(r.image, "base64"),
      );
      if ([2, 3].includes(i)) assert.ok(r.low > 0.52, "clear summit");
      if (i === 0 || i === 7) assert.ok(Math.abs(r.low) < 0.01);
      assert.ok(gap < 0.001);
    }
    assert.ok(
      rows.some((r) => r.points.length === 4) &&
        rows.some((r) => r.points.length > 4),
    );
    await tap("全園");
  }
  assert.deepEqual(errors, []);
  console.log("ridge OK");
} finally {
  await b.close();
}
