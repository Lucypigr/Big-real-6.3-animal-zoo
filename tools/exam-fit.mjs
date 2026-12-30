import { chromium } from "playwright";
import { demo, tick } from "../src/world.ts";
import { recruit, request } from "../src/vet.ts";
import { borrow } from "../src/finance.ts";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT || "/tmp/exam-fit";
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 740, height: 420 } });
  p.setDefaultTimeout(90000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(process.env.URL + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length >= 3);
  await p.click("#pause");
  await p.evaluate(() => {
    lab.v.engine.stopRenderLoop();
    window.pose = (id) => {
      const v = lab.v;
      v.engine.beginFrame();
      v.draw(0, 0);
      v.engine.endFrame();
      return v.scene.transformNodes.find(
        (n) => n.name === "actor" && n.metadata?.id === id,
      );
    };
  });
  const rows = [];
  for (const species of [
    "非洲草原象",
    "甲龍",
    "洞熊",
    "赤狐",
    "灣鱷",
    "平原斑馬",
  ]) {
    const w = demo(species);
    if (w.cash < 120) borrow(w, 600);
    assert.equal(recruit(w), "");
    w.vet.auto = false;
    const a = w.animals[0];
    assert.equal(request(w, a.id), "");
    for (let n = 0; n < 1500 && !w.vet.progress; n++) tick(w);
    assert.equal(w.vet.progress, 1, species);
    await p.evaluate((w) => {
      const v = lab.v,
        s = lab.world();
      for (const k in s) delete s[k];
      Object.assign(s, w);
      v.reset();
      v.focus();
      v.cam.target.copyFrom(v.position(w.animals[0].p));
      v.cam.radius = 7;
      v.cam.alpha = -1.6;
      v.cam.beta = 0.96;
    }, w);
    await p.waitForFunction(
      (id) =>
        pose(id)
          ?.getChildMeshes()
          .some((m) => m.skeleton) && lab.v.scene.isReady(),
      a.id,
    );
    for (const progress of [4, 12, 20, 28, 36]) {
      while (w.vet.progress < progress && w.time < 1800) tick(w);
      assert.equal(w.vet.progress, progress);
      const { jpg, ...sample } = await p.evaluate((w) => {
        Object.assign(lab.world(), w);
        const animal = pose(w.vet.target);
        const vet = lab.v.scene.transformNodes.find(
          (n) => n.name === "actor" && n.metadata?.id === -4,
        ).position;
        let min = Infinity,
          count = 0;
        for (const mesh of animal.getChildMeshes().filter((m) => m.skeleton)) {
          const xyz = mesh.getPositionData(true, true),
            mat = mesh.computeWorldMatrix(true).m;
          for (let j = 0; j < xyz.length; j += 3) {
            const [a, b, c] = xyz.subarray(j, j + 3);
            const y = mat[1] * a + mat[5] * b + mat[9] * c + mat[13] - vet.y;
            if (y < 0 || y > 1.8) continue;
            const x = mat[0] * a + mat[4] * b + mat[8] * c + mat[12] - vet.x;
            const z = mat[2] * a + mat[6] * b + mat[10] * c + mat[14] - vet.z;
            min = Math.min(min, Math.hypot(x, z));
            count++;
          }
        }
        return {
          count,
          min,
          lod: animal.metadata.lod,
          jpg: lab.v.engine
            .getRenderingCanvas()
            .toDataURL("image/jpeg", 0.87)
            .split(",")[1],
        };
      }, w);
      rows.push({ species, progress, ...sample });
      fs.writeFileSync(
        out + "/" + species + progress + ".jpg",
        Buffer.from(jpg, "base64"),
      );
    }
    console.log(
      species,
      rows.slice(-5).map((s) => s.min?.toFixed(3)),
    );
    fs.writeFileSync(out + "/fit.json", JSON.stringify(rows, null, 2));
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
