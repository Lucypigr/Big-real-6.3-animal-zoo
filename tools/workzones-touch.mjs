import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT || "/tmp/workzones-stills";
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  p.on("dialog", (d) => d.accept());
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(90000);
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  const ready = () => p.waitForFunction(() => window.lab?.frames.length > 2);
  await ready();
  const by = (name) => p.getByRole("button", { name, exact: true });
  const tap = (name) => by(name).tap();
  const snap = (name) => p.screenshot({ path: out + "/" + name + ".jpg" });
  const state = () => p.evaluate(() => lab.world());
  const cell = async (i) => p.locator('[data-area="' + i + '"]').tap();
  await tap("暫停");
  await tap("更多");await tap("示範園區");
  await tap("八景園");
  const team = async () => {
    await tap("營運");
    await tap("員工與後勤");await tap("員工管理");
  };
  await team();
  await tap("招募維護員 $90");
  await tap("分區派工");
  const initial = await state();
  await cell(0);
  await cell(0);
  await tap("套用分區");
  assert.ok(
    (await p.locator("section p").first().textContent()).includes("區內沒有"),
  );
  assert.deepEqual(await state(), initial);
  await tap("撤回末區");
  for (const n of [16, 96, 143, 190]) await cell(n);
  assert.deepEqual(await state(), initial);
  await tap("套用分區");
  await snap("zones");
  const zones = [
    [16, 96],
    [143, 190],
  ];
  assert.deepEqual((await state()).workzones.補給員, zones);
  await tap("維護員");
  await cell(6);
  await cell(6);
  await tap("套用分區");
  assert.deepEqual((await state()).workzones.維護員, [[6, 6]]);
  await tap("返回值勤");
  await tap("返回營運");
  await tap("員工與後勤");await tap("補給排程");
  await tap("巡迴補給 $180");
  await tap("繼續");
  await p.waitForFunction(() => {
    const k = lab.world().keeper;
    if (k.job !== 174) return false;
    document.querySelector("#pause").click();
    return true;
  });
  const enroute = await state();
  assert.equal(enroute.keeper.cart.drops, 1);
  assert.ok(enroute.land[35].stock > initial.land[35].stock);
  await snap("orders");
  await tap("更多");await tap("存檔");
  await tap("存入甲");
  await tap("載入甲");
  assert.deepEqual(await state(), enroute);
  await tap("繼續");
  await p.waitForFunction(() => lab.world().keeper.cart.drops >= 2);
  await tap("暫停");
  const done = await state();
  assert.ok(done.land[174].stock > initial.land[174].stock);
  await team();
  await tap("分區派工");
  await tap("改為全園");
  await tap("套用分區");
  assert.deepEqual((await state()).workzones, { 維護員: [[6, 6]] });
  assert.deepEqual(errors, []);
  console.log("PASS", done.time, done.workzones, done.keeper.cart);
} finally {
  await browser.close();
}
