import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fresh, edit, tick } from "../src/world.ts";
const park = fresh();
assert.equal(edit(park, 81, "林木"), "");
park.land[81].wood = "針葉";
const out = process.env.OUT || "/tmp/leaves";
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({ viewport: { width: 880, height: 500 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 150));
  });
  await p.goto(process.env.URL + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 2);
  await p.getByRole("button", { name: "暫停", exact: true }).click();
  await p.evaluate((park) => {
    const { v } = lab;
    v.engine.stopRenderLoop();
    const w = lab.world();
    for (const key of Object.keys(w)) delete w[key];
    Object.assign(w, park);
    v.reset();
  }, park);
  for (const [region, start, samples] of [
    [1, 4910, [4910, 4927, 4940, 4954]],
    [5, 0, [99, 200, 299]],
  ]) {
    const w = structuredClone(park);
    w.climate = { version: 1, seed: 1, region };
    w.time = start;
    for (const time of samples) {
      while (w.time < time) tick(w);
      const result = await p.evaluate(
        async ({ time, climate }) => {
          const { v } = lab;
          Object.assign(lab.world(), { time, climate });
          const snow = climate.region === 5;
          v.cam.target.copyFrom(v.position(79));
          v.cam.target.y += snow ? 2.9 : 1.28;
          v.cam.target.x += snow ? 3 : 0;
          v.cam.alpha = -1.35;
          v.cam.beta = snow ? 0.98 : 1.25;
          v.cam.radius = snow ? 11 : 5;
          const draw = () => {
            v.engine.beginFrame();
            v.draw(0, 0);
            v.engine.endFrame();
          };
          draw();
          await v.scene.whenReadyAsync();
          draw();
          draw();
          const batch = v.scene.getMeshByName("autumn leaves");
          return {
            image: v.engine
              .getRenderingCanvas()
              .toDataURL("image/jpeg", 0.95)
              .split(",")[1],
            count: batch?.subMeshes[0].indexCount ?? 0,
          };
        },
        { time, climate: w.climate },
      );
      console.log(region, time, w.climate.snow, result.count);
      assert.equal(result.count > 0, region === 1);
      fs.writeFileSync(
        out + "/" + time + ".jpg",
        Buffer.from(result.image, "base64"),
      );
    }
  }
  assert.deepEqual(errors, []);
  console.log("PASS");
} finally {
  await b.close();
}
