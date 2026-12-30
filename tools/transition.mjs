import { tick, catalog } from "../src/world.ts";
import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const out = process.env.OUT || "/tmp/transition";
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 480, height: 292 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message.slice(0, 125));
  });
  p.on("dialog", (d) => d.accept());
  p.setDefaultTimeout(150000);
  const tap = (name) => p.getByRole("button", { name, exact: true }).tap();
  await p.goto((process.env.URL || "http://127.0.0.1:4364") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 2);
  await tap("暫停");
  await p.evaluate(() => {
    lab.v.engine.stopRenderLoop();
    lab.v.quality(1);
  });
  const report = {};
  const families = process.env.SHORE
    ? ["ichthyosaurs", "catsharks", "skates", "cetaceans"]
    : process.env.REELS
      ? ["sauropods", "bears", "elephants", "ichthyosaurs"]
      : process.env.GROUND
        ? ["bears", "elephants", "primates", "terrapins"]
        : [
            "hadrosaurs",
            "sauropods",
            "stegosaurs",
            "ankylosaurs",
            "ceratopsians",
            "dromaeosaurs",
          ];
  for (const family of families) {
    if (process.env.ONLY && family !== process.env.ONLY) continue;
    const models = JSON.parse(
      fs.readFileSync("src/" + family + ".json"),
    ).species;
    const [name] = Object.keys(models);
    const { length, asset } = models[name];
    await tap("存檔");
    await tap(name + (catalog[name].domain === "水生" ? "池" : "園"));
    await tap("追蹤");
    const w = await p.evaluate(() => lab.world());
    assert.equal(w.animals[0].species, name);
    const probe = structuredClone(w);
    let meal = 0;
    while (probe.animals[0].action !== "進食" && meal < 120) {
      tick(probe);
      meal++;
    }
    assert.ok(meal < 120);
    const frames = [];
    for (let i = 0; i <= meal + 5; i++) {
      if (i >= meal - 8) frames.push(structuredClone(w));
      tick(w);
    }
    assert.equal(frames[7].animals[0].action, "覓食");
    assert.equal(frames[8].animals[0].action, "進食");
    const shots = await p.evaluate(
      async ({ frames, length }) => {
        const v = lab.v,
          id = frames[0].animals[0].id;
        const actor = () =>
          v.scene.transformNodes.find(
            (n) => n.name === "actor" && n.metadata?.id === id,
          );
        function draw() {
          v.engine.beginFrame();
          v.draw(0, 0);
          v.engine.endFrame();
        }
        v.focus(id);
        Object.assign(lab.world(), frames[0]);
        for (let j = 0; j < 160; j++) {
          draw();
          if (actor()?.metadata.lod === "" && v.scene.isReady()) break;
          await new Promise((r) => setTimeout(r, 55));
        }
        const root = actor();
        if (root?.metadata.lod !== "") throw Error("missing near mesh");
        const rig = root.getChildMeshes().find((m) => m.skeleton).skeleton;
        v.cam.alpha = Math.PI - root.rotation.y + 1.3;
        v.cam.beta = 1.24;
        v.cam.radius = Math.min(12, length * 1.45);
        return frames.slice(1).map((f, index) => {
          Object.assign(lab.world(), f);
          draw();
          if (index < 5) return null;
          const joints = Object.fromEntries(
            rig.bones.map((b) => [
              b.name,
              b.getTransformNode().position.asArray(),
            ]),
          );
          const shore = v.scene.getMeshByName("shore rocks");
          return {
            shore: shore && [shore.subMeshes[0].indexCount, shore.getTotalIndices()],
            joints,
            scale: Math.abs(root.scaling.x),
            image: v.engine
              .getRenderingCanvas()
              .toDataURL("image/jpeg", 0.92)
              .split(",")[1],
          };
        });
      },
      { frames, length },
    );
    shots.splice(0, 5);
    const series = [];
    for (const [i, s] of shots.entries()) {
      fs.writeFileSync(
        out + "/" + asset + i + ".jpg",
        Buffer.from(s.image, "base64"),
      );
      if (!i) continue;
      const moves = Object.entries(s.joints).map(([k, v]) => [
        k,
        Math.round(
          1000 *
            s.scale *
            Math.hypot(...v.map((x, j) => x - shots[i - 1].joints[k][j])),
        ),
      ]);
      series.push(moves.sort((a, b) => b[1] - a[1])[0]);
    }
    console.log(name, JSON.stringify(series));
    report[name] = { asset, series };
    if (process.env.SHORE) {
      const counts = shots.map(s => s.shore);
      assert.ok(counts.every(c => c && c[0] >= 0 && c[0] <= c[1] && c[1] > 0));
      report[name].shore = counts;
    }
  }
  assert.deepEqual(errors, []);
  fs.writeFileSync(out + "/report.json", JSON.stringify(report, null, 2));
} finally {
  await browser.close();
}
