// Same park, same individuals and frozen simulation in both builds.
import { chromium } from "playwright";
import { catalog } from "../src/world.ts";
import assert from "node:assert/strict";
import fs from "node:fs";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    viewport: { width: 648, height: 360 },
    hasTouch: true,
  });
  if (process.env.BASE_DIR)
    await p.route("**/*", (route) => {
      const file =
        new URL(route.request().url()).pathname.slice(1) || "index.html";
      if (
        !file.includes("..") &&
        fs.existsSync(process.env.BASE_DIR + "/" + file)
      )
        return route.fulfill({ path: process.env.BASE_DIR + "/" + file });
      return route.abort();
    });
  const cdp = await p.context().newCDPSession(p);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error" || m.text().includes("GL_INVALID"))
      errors.push(m.text().slice(0, 140));
  });
  p.on("dialog", (d) => d.accept());
  p.setDefaultTimeout(90000);
  const tap = (name) => p.getByRole("button", { name, exact: true }).tap();
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(
    () => window.lab?.frames.length > 3 && !document.querySelector("#arrival"),
  );
  await tap("暫停");
  await tap("存檔");
  await tap("八景園");
  await p.waitForFunction(
    () => lab.v.residentModels().length >= 8 && lab.v.scene.isReady(),
  );
  const initial = await p.evaluate(() => {
    lab.v.engine.stopRenderLoop();
    return lab.world();
  });
  const ids = new Map(
    initial.animals.map((a) => [catalog[a.species].asset, a.id]),
  );
  assert.equal(ids.size, 8);
  const first = [...ids.keys()][0];
  const report = [];
  for (const asset of [...ids.keys(), null, first, null]) {
    const sample = await p.evaluate(
      async ({ id, asset }) => {
        const v = lab.v;
        v.focus(id, 0, !!id);
        function render() {
          v.engine.beginFrame();
          v.draw(0, 0);
          v.engine.endFrame();
        }
        for (let i = 0; i < 90; i++) {
          render();
          const actors = v.scene.transformNodes.filter(
            (n) =>
              n.name === "actor" && n.getChildMeshes().some((m) => m.skeleton),
          );
          if (
            actors.length === 9 &&
            (asset
              ? actors.find((n) => n.metadata.id === id)?.metadata.lod === ""
              : actors.every((n) => n.metadata.lod === "-far")) &&
            v.scene.isReady()
          )
            break;
          await new Promise((r) => setTimeout(r, 60));
          if (i === 89) throw Error("missing actors or LOD " + asset);
        }
        render();
        return {
          asset,
          models: v.residentModels().sort(),
          textures: v.scene.getEngine().getLoadedTexturesCache().length,
          geometries: v.scene.geometries.length,
          heap: performance.memory?.usedJSHeapSize,
        };
      },
      { id: ids.get(asset) ?? 0, asset },
    );
    console.log(asset, sample.models.length, sample.textures);
    if (asset) assert.ok(sample.models.includes(asset));
    assert.equal(sample.models.filter((k) => k.endsWith("-far")).length, 8);
    if (!asset) {
      await cdp.send("HeapProfiler.collectGarbage");
      sample.retained = await cdp.send("Runtime.getHeapUsage");
    }
    if (process.env.SHOTS && asset && !report.some((s) => s.asset === asset)) {
      const snap = await p.evaluate(() => {
        const v = lab.v;
        v.engine.beginFrame();
        v.draw(0, 0);
        v.engine.endFrame();
        return v.engine
          .getRenderingCanvas()
          .toDataURL("image/jpeg", 0.94)
          .split(",")[1];
      });
      fs.writeFileSync(
        process.env.SHOTS + "/" + asset + ".jpg",
        Buffer.from(snap, "base64"),
      );
    }
    report.push(sample);
  }
  assert.deepEqual(await p.evaluate(() => lab.world()), initial);
  assert.deepEqual(errors, []);
  fs.writeFileSync(process.env.OUT, JSON.stringify(report, null, 2) + "\n");
  if (!process.env.BASELINE)
    for (const s of report.filter((x) => !x.asset))
      assert.ok(s.models.length <= 12);
} finally {
  await b.close();
}
