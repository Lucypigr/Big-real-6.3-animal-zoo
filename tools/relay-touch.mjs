import { tick, edit } from "../src/world.ts";
import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const cart = !!process.env.CART;
const out = process.env.OUT || "/tmp/relay103";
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
  p.setDefaultTimeout(90000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  const state = () => p.evaluate(() => lab.world());
  const tap = (name) => (
    console.log(name),
    p.getByRole("button", { name, exact: true }).tap()
  );
  const shot = (name) => p.screenshot({ path: out + "/" + name + ".jpg" });
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 2);
  await tap("暫停");
  await tap("存檔");
  const advance = async (n) => {
    const w = await state();
    for (let i = 0; i < n; i++) tick(w);
    await p.evaluate((s) => {
      Object.assign(lab.world(), s);
      lab.v.rebuild();
    }, w);
    return w;
  };
  await tap("錦鯉池");
  const seed = await state();
  assert.equal(edit(seed, 80, "補料"), "");
  await p.evaluate((w) => Object.assign(lab.world(), w), seed);
  const open = async () => {
    await tap("營運");
    await tap("入口倉");
  };
  if (cart) {
    await tap("營運");
    await tap("補給排程");
    await tap("巡迴補給 $180");
    assert.equal((await state()).cash, seed.cash - 180);
    await tap("返回營運");
    await tap("入口倉");
  } else await open();
  await tap("建入口倉 $120");
  await tap("站間調撥");
  const choose = async () => {
    await tap("食臺 6,6 · 20 份");
    await tap("食臺 10,8 · 10 份");
    await tap(cart ? "推車調撥十份" : "派員調撥五份");
  };
  await choose();
  await tap("取消調撥");
  assert.equal((await state()).depot.relay, undefined);
  await choose();
  const load = await advance(cart ? 98 : 180);
  assert.equal(load.depot.relay.phase, "送達");
  await tap("返回入口倉");
  await tap("站間調撥");
  if (cart) {
    await p.waitForFunction(
      () =>
        lab.v.scene.meshes.filter((m) => m.name === "補給箱" && m.isEnabled())
          .length === 2,
    );
    await shot("manifest");
    await tap("營運");
    await tap("跟拍補給員");
    const frame = await p.evaluate(() => lab.frames.length);
    await p.waitForFunction((n) => lab.frames.length > n + 2, frame);
  }
  await shot("carrying");
  await tap("存檔");
  await tap("存入甲");
  await open();
  await tap("站間調撥");
  await tap("退回原站");
  assert.equal((await state()).depot.relay.phase, "退回");
  const returned = await advance(100);
  assert.equal(returned.depot.relay, undefined);
  assert.equal(returned.land[80].stock, load.land[80].stock + (cart ? 10 : 5));
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), load);
  const end = await advance(cart ? 50 : 112);
  assert.equal(end.depot.moved, 1);
  assert.equal(end.depot.used, 0);
  assert.equal(end.land[114].stock, cart ? 19 : 13);
  await p.setViewportSize({ width: 844, height: 390 });
  await open();
  await tap("站間調撥");
  if (cart) {
    assert.equal(end.keeper.cart.drops, 0);
    assert.equal(end.finance.totals.supplies, load.finance.totals.supplies);
    await p.waitForFunction(
      () =>
        !lab.v.scene.meshes.some((m) => m.name === "補給箱" && m.isEnabled()),
    );
  }
  await shot("done");
  assert.deepEqual(errors, []);
  console.log("PASS", end.depot, end.land[80].stock, end.land[114].stock);
} finally {
  await b.close();
}
