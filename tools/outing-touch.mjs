import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const out = process.env.OUT || "/tmp/outing2";
fs.mkdirSync(out, { recursive: true });
const p = await b.newPage({
  viewport: { width: 844, height: 390 },
  hasTouch: true,
  isMobile: true,
});
const errors = [];
p.on("pageerror", (e) => {
  errors.push(e.message);
  console.log(e.message);
});
p.on("dialog", (d) => d.accept());
p.setDefaultTimeout(90000);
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
  await tap("建造");
  await tap("驛站 $240");
  const [x, y] = await p.evaluate(() => {
    const v = lab.v,
      vec = v.position(21);
    const r = vec.constructor.Project(
      vec,
      v.cam.getWorldMatrix().constructor.Identity(),
      v.scene.getTransformMatrix(),
      v.cam.viewport.toGlobal(innerWidth, innerHeight),
    );
    return [r.x, r.y];
  });
  await p.touchscreen.tap(x, y);
  assert.equal((await state()).land[21].type, "驛站");
  await tap("營運");
  await tap("團體與驛站");
  await tap("開放分組入園");
  assert.ok((await state()).parties);
  await tap("營運");
  await tap("1×");
  await tap("2×");
  await tap("繼續");
  await p.waitForFunction(() => lab.world().land[21].service >= 7);
  await p.evaluate(() => document.querySelector("#pause").click());
  const current = await state();
  assert.ok(current.land[21].queue.length > 0);
  await tap("存檔");
  await tap("存入乙");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入乙");
  assert.deepEqual((await state()).land[21], current.land[21]);
  await tap("營運");
  await tap("團體與驛站");
  await snap("panel");
  await tap("查看驛站 7・2");
  await p.waitForTimeout(700);
  await snap("seat");
  await tap("繼續");
  await p.waitForFunction(() => lab.world().reviews.some((r) => r.rested));
  await tap("暫停");
  await tap("營運");
  await tap("離園回饋");
  await snap("review");
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
