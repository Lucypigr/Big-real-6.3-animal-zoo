import { scuteModels } from "../src/scuteAge.ts";
import { freshwaterModels } from "../src/freshwaterAge.ts";
import { reefModels } from "../src/catsharks.ts";
import { chromium } from "playwright";
import { demo, tick, catalog } from "../src/world.ts";
import { seniorAt } from "../src/growth.ts";
import { burrows } from "../src/foxes.ts";
import fs from "node:fs";
import assert from "node:assert/strict";
const out = process.env.OUT || "/tmp/elder-look";
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 720, height: 440 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(90000);
  await p.goto(process.env.URL + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 3);
  await p.click("#pause");
  await p.evaluate(() => {
    lab.v.engine.stopRenderLoop();
    window.draw = () => {
      const v = lab.v;
      v.engine.beginFrame();
      v.draw(0, 0);
      v.engine.endFrame();
      return v.scene.transformNodes.find(
        (n) => n.name === "actor" && n.metadata?.id === 1,
      );
    };
  });
  for (const species of process.argv.includes("--scutes")
    ? Object.keys(scuteModels)
    : process.argv.includes("--pond")
      ? Object.keys(freshwaterModels)
      : process.argv.includes("--reef")
        ? Object.keys(reefModels)
        : process.argv.includes("--marine")
          ? ["港灣鼠海豚", "普通魚龍", "蛇頸龍", "硬椎龍"]
          : (process.env.SPECIES?.split(",") ?? Object.keys(burrows))) {
    const w = demo(species),
      a = w.animals[0];
    for (let i = 0; i < 700 && a.t < 0.35; i++) tick(w);
    const age = seniorAt(a);
    w.time = age;
    a.adultSince = 1;
    await p.evaluate((w) => {
      const s = lab.world();
      for (const k of Object.keys(s)) delete s[k];
      Object.assign(s, w);
      lab.v.reset();
      lab.v.focus(1);
    }, w);
    await p.waitForFunction(
      () =>
        draw()?.metadata.lod === "" &&
        lab.v.scene.isReady() &&
        draw()
          .getChildMeshes()
          .some((m) => m.skeleton),
    );
    const swim = [];
    if (process.argv.includes("--swim")) {
      a.adultSince = 0;
      for (let i = 0; i < 3; i++) {
        for (let n = 0; n < 3; n++) tick(w);
        swim.push(structuredClone(w));
      }
      assert.ok(
        swim.some((s) => s.animals[0].p !== a.p || s.animals[0].t !== a.t),
        species + " 沒有移動",
      );
    }
    const images = await p.evaluate(
      ([length, zoom, marine, swim]) => {
        const v = lab.v,
          root = draw(),
          m = root.getChildMeshes().find((m) => m.skeleton);
        v.cam.alpha = Math.PI - root.rotation.y + 1.02;
        v.cam.beta = marine ? 0.65 : 1.26;
        v.cam.radius = Math.min(4.1, length * 0.97) * zoom;
        draw();
        const snap = () => {
          draw();
          return v.engine
            .getRenderingCanvas()
            .toDataURL("image/jpeg", 0.94)
            .split(",")[1];
        };
        const adult = snap(),
          base = m.geometry;
        lab.world().animals[0].adultSince = 0;
        const silver = snap();
        if (m.geometry === base) throw Error("senior geometry missing");
        const frames = [adult, silver];
        for (const snapshot of swim) {
          Object.assign(lab.world(), snapshot);
          frames.push(snap());
        }
        return frames;
      },
      [
        catalog[species].length,
        Number(process.env.DISTANCE || 1),
        process.argv.includes("--scutes") ||
          process.argv.includes("--pond") ||
          process.argv.includes("--marine") ||
          process.argv.includes("--reef"),
        swim,
      ],
    );
    images.forEach((img, i) =>
      fs.writeFileSync(
        out + "/" + species + i + ".jpg",
        Buffer.from(img, "base64"),
      ),
    );
    console.log(species);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
