import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const out = process.env.OUT || "/tmp/mixproof";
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
  await p.goto((process.env.URL || "http://127.0.0.1:4195") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 2);
  await tap("暫停");
  await tap("存檔");
  await tap("空地新園");
  await tap("營運");
  await tap("混養管理");
  await tap("風險管理");
  await snap("settings");
  async function place(name, cell) {
    await tap("照護");
    await tap(name);
    const [x, y] = await p.evaluate((q) => {
      const v = lab.v,
        pt = v.position(q);
      const r = pt.constructor.Project(
        pt,
        v.cam.getWorldMatrix().constructor.Identity(),
        v.scene.getTransformMatrix(),
        v.cam.viewport.toGlobal(innerWidth, innerHeight),
      );
      return [r.x, r.y];
    }, cell);
    await p.touchscreen.tap(x, y);
    assert.equal((await state()).animals.at(-1)?.p, cell);
  }
  await place("異齒龍 $760", 82);
  await place("梅花鹿 $460", 84);
  await tap("繼續");
  await p.waitForFunction(() =>
    lab.world().animals.some((a) => a.action === "逃避"),
  );
  await tap("暫停");
  const w = await state();
  await snap("chase");
  await tap("營運");
  await tap("混養管理");
  await snap("warning");
  await tap("緊急分流 $30");
  assert.equal((await state()).cash, w.cash - 30);
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.equal((await state()).mixing.until, w.time + 300);
  await tap("營運");
  await tap("混養管理");
  await snap("calm");
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
