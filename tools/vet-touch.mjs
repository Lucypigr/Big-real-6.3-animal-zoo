import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/vet-touch";
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  p.setDefaultTimeout(45000);
  const tap = async (name) => {
    console.log(String(name));
    await p
      .getByRole("button", { name, exact: typeof name === "string" })
      .tap();
  };
  const state = () => p.evaluate(() => lab.world());
  const shot = async (name) => {
    assert.ok(
      await p
        .locator("section")
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    );
    await p.screenshot({ path: out + "/" + name + ".jpg" });
  };
  // Accelerate only the waits. Use the authoritative simulation for every tick.
  const advance = async (n) => {
    const w = await state();
    for (let i = 0; i < n; i++) tick(w);
    await p.evaluate((snapshot) => {
      Object.assign(lab.world(), snapshot);
      lab.v.rebuild();
    }, w);
  };
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length >= 3);
  await tap("暫停");
  await tap("存檔");
  await tap("空地新園");
  await tap("建造");
  await tap("二疊紀藍圖");
  await tap("興建第 1 期 · $4105");
  await tap("營運");
  await tap("聘請補給員");
  await tap("開園");
  // Seed a pre-existing injury, then use only player commands and normal ticks.
  await p.evaluate(() => {
    lab.world().animals[0].health = 52;
  });
  await tap("獸醫巡診");
  await tap("聘請獸醫 $120");
  await tap("改為僅預約");
  await tap("工作區 · 全園");
  await tap("個體名單");
  await tap("楔齒龍 #1");
  await tap("預約巡診");
  assert.deepEqual((await state()).vet.orders, [1]);
  await tap("返回值班");
  await tap("追蹤獸醫");
  await advance(103);
  const during = await state();
  assert.equal(during.animals[0].health, 52);
  assert.ok(during.vet.progress > 0);
  await p.screenshot({ path: out + "/exam.jpg" });
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), during);
  await advance(114);
  const after = await state();
  assert.equal(after.animals[0].health, 100);
  assert.equal(after.vet.treatments, 1);
  assert.equal(after.vet.stock, 1);
  await tap("營運");
  await tap("獸醫巡診");
  await tap("病歷");
  await shot("diagnosed");
  await tap("返回值班");
  await tap("藥箱整備");
  await tap("排休返站");
  await tap("補 3 份藥 $60");
  await tap("保養 $25");
  await tap("訓練 $160");
  await tap("開始值班");
  await p.setViewportSize({ width: 844, height: 390 });
  await shot("replenished");
  const end = await state();
  assert.equal(end.cash, after.cash - 245);
  assert.equal(end.vet.stock, 4);
  assert.ok(end.vet.trained);
  assert.equal(end.vet.wear, 0);
  assert.deepEqual(errors, []);
  console.log("PASS", end.vet.history, end.vet.stock, end.vet.zone);
} finally {
  await b.close();
}
