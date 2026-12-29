// Compare paired, GPU-synchronized passes, not player FPS. The baseline ZIP
// may differ from dist only in era.js. Both tabs share a Chromium process.
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT;
const baseline = "docs/field-0.1.32.zip";
const read = (name) =>
  execFileSync("unzip", ["-p", baseline, name], { maxBuffer: 16e6 });
for (const name of execFileSync("unzip", ["-Z1", baseline], {
  encoding: "utf8",
})
  .trim()
  .split("\n"))
  if (name !== "era.js")
    assert.ok(read(name).equals(fs.readFileSync("dist/" + name)), name);
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const errors = [];
const frames = async (p, n) =>
  p.evaluate(async (n) => {
    const { v } = lab,
      { engine, scene } = v;
    const times = [];
    for (let i = 0; i < n; i++) {
      const before = engine._drawCalls.current;
      const start = performance.now();
      engine.beginFrame();
      v.draw(0, 0);
      engine.endFrame();
      await engine.readPixels(0, 0, 1, 1);
      times.push({
        ms: Math.round((performance.now() - start) * 10) / 10,
        draws: engine._drawCalls.current - before,
        tri: scene.getActiveIndices() / 3,
      });
    }
    return times;
  }, n);
try {
  const tabs = [];
  let state;
  for (const tag of ["before", "after"]) {
    const p = await browser.newPage({
      viewport: { width: 844, height: 390 },
      isMobile: true,
      hasTouch: true,
    });
    p.setDefaultTimeout(90000);
    p.on("dialog", (d) => d.accept());
    p.on("pageerror", (e) => errors.push(e.message));
    if (tag === "before")
      await p.route(/\/era\.js(?:\?v=[a-f0-9]+)?$/, (r) =>
        r.fulfill({ body: read("era.js"), contentType: "text/javascript" }),
      );
    await p.goto(process.env.URL + "/?lab&gl2&fullrender");
    await p.waitForFunction(() => window.lab?.frames.length > 3);
    for (const name of ["暫停", "存檔", "八景園", "全園"])
      await p.getByRole("button", { name, exact: true }).tap();
    await p.waitForFunction(() => lab.v.scene.isReady());
    const snapshot = await p.evaluate(() => {
      lab.v.engine.stopRenderLoop();
      return lab.world();
    });
    state ??= snapshot;
    assert.deepEqual(snapshot, state);
    tabs.push(p);
  }
  const result = {};
  for (const [name, id] of [
    ["park", 0],
    ["koi", 1],
    ["sail", 32],
  ]) {
    for (const [i, p] of tabs.entries()) {
      if (id) await p.evaluate((id) => lab.v.focus(id), id);
      for (let n = 0; n < 30; n++) {
        await frames(p, 1);
        if (
          await p.evaluate(
            (id) =>
              lab.v.scene.isReady() &&
              (!id ||
                lab.v.scene.transformNodes.some(
                  (m) =>
                    m.name === "actor" &&
                    m.metadata.id === id &&
                    m.metadata.lod === "",
                )),
            id,
          )
        )
          break;
        assert.ok(n < 29, "LOD not ready");
      }
      await frames(p, 4);
      await p.screenshot({ path: out + "/" + name + i + ".png" });
    }
    const runs = [[], []];
    for (const i of [0, 1, 1, 0, 1, 0, 0, 1]) {
      const samples = await frames(tabs[i], 5);
      runs[i].push(...samples.slice(1));
    }
    result[name] = runs.map((samples) => {
      const times = samples.map((s) => s.ms).sort((a, b) => a - b);
      assert.equal(new Set(samples.map((s) => s.tri)).size, 1);
      assert.equal(new Set(samples.map((s) => s.draws)).size, 1);
      return {
        draws: samples[0].draws,
        tri: samples[0].tri,
        median: (times[7] + times[8]) / 2,
        times,
      };
    });
    console.log(name, JSON.stringify(result[name]));
    for (const p of tabs)
      assert.deepEqual(await p.evaluate(() => lab.world()), state);
  }
  assert.deepEqual(errors, []);
  fs.writeFileSync(
    out + "/paired.json",
    JSON.stringify(result, null, 2) + "\n",
  );
} finally {
  await browser.close();
}
