import { tick } from "../src/world.ts";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT || "/tmp/vehicles257";
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const p = await b.newPage({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
});
const errors = [];
p.on("dialog", (d) => d.accept());
p.on("pageerror", (e) => {
  console.log(e.message);
  errors.push(e.message);
});
p.setDefaultTimeout(60000);
const button = (name) => p.getByRole("button", { name, exact: true });
const tap = async (name) => {
  await button(name).tap();
  console.log(name);
};
const snap = (name) => p.screenshot({ path: out + "/" + name + ".jpg" });
const state = () => p.evaluate(() => lab.world());
try {
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 2);
  await tap("暫停");

  for (const species of ["錦鯉", "普氏野馬", "亞洲象", "赤狐"]) {
    await tap("存檔");
    await tap("空地新園");

    const w = fresh();
    const fixture = demo(species, false, true);
    w.land = structuredClone(fixture.land);

    assert.equal(establish(w), "");
    const s = w.institute;
    const refill = () => {
      if (!s.materials) assert.equal(supplies(w), "");
    };
    while (s.current?.phase !== "可安置") {
      assert.ok(w.time < 6000, species);
      refill();
      assert.equal(commission(w, species, nextTask(w, species)), "");
      while (s.current?.due) tick(w);
    }
    const plots = [
      ...fixture.animals.map((a) => a.p),
      ...w.land
        .map((_, p) => p)
        .filter((p) => p % 15 >= 4 && p % 15 <= 10 && p >= 79 && p < 165),
    ];

    const q = plots.find((q) => !dispatch(structuredClone(w), q));
    assert.ok(q, species);
    await p.evaluate((s) => {
      Object.assign(lab.world(), s);
      lab.v.rebuild();
    }, w);
    await tap("營運");
    await tap("圖鑑與研究");
    if (await button("查看" + species + "委託").count())
      await tap("查看" + species + "委託");
    await tap("專員護送");
    await p.waitForTimeout(550);
    const [x, y] = await p.evaluate((q) => {
      const v = lab.v,
        vec = v.position(q),
        V = vec.constructor,
        r = V.Project(
          vec,
          v.cam.getWorldMatrix().constructor.Identity(),
          v.scene.getTransformMatrix(),
          v.cam.viewport.toGlobal(innerWidth, innerHeight),
        );
      return [r.x, r.y];
    }, q);
    await p.touchscreen.tap(x, y);
    const live = await state();
    assert.equal(live.institute.escort?.cargo, species);
    const mode = vehicle(species);
    async function show(label, stop) {
      for (let i = 0; i < 450 && !stop(live.institute.escort); i++) tick(live);
      assert.ok(stop(live.institute.escort));
      await p.evaluate((s) => {
        Object.assign(lab.world(), s);
        window.readyAt = lab.frames.length + 4;
      }, live);
      await p.waitForFunction(
        () => lab.frames.length >= window.readyAt && lab.v.scene.isReady(),
      );
      assert.ok(
        await p.evaluate(
          (kind) =>
            lab.v.scene.meshes.some(
              (m) => m.name === "visitor-" + kind && m.isEnabled(),
            ),
          mode === "提箱" ? "transport" : mode,
        ),
      );
      await snap(mode + label);
      console.log(mode, label);
    }
    await show("road", (e) => e.p === 37 && e.t > 0.23);
    await show("gate", (e) => e.work === 10);
    while (live.institute.escort && live.time < w.time + 500) tick(live);
    assert.equal(live.animals[0].species, species);
    assert.equal(live.institute.escort, undefined);
  }
  assert.deepEqual(errors, []);
  console.log("PASS");
} finally {
  await b.close();
}
import { fresh, demo } from "../src/world.ts";
import { establish, commission, nextTask, supplies } from "../src/institute.ts";
import { dispatch } from "../src/transfer.ts";
import { vehicle } from "../src/escortVehicle.ts";
