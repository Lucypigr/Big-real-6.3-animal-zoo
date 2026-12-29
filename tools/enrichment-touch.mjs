import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT || "/tmp/enrichment-stills";
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 844, height: 390 },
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
  const tap = async (name) => {
    try {
      await by(name).tap({ timeout: 22000 });
    } catch (e) {
      await snap("error");
      throw e;
    }
  };
  const snap = (name) => p.screenshot({ path: out + "/" + name + ".jpg" });
  const state = () => p.evaluate(() => lab.world());
  const point = async (i) => {
    const [x, y] = await p.evaluate((i) => {
      const { v } = lab,
        a = v.position(i);
      const r = a.constructor.Project(
        a,
        v.cam.getWorldMatrix().constructor.Identity(),
        v.scene.getTransformMatrix(),
        v.cam.viewport.toGlobal(innerWidth, innerHeight),
      );
      return [r.x, r.y];
    }, i);
    await p.touchscreen.tap(x, y);
  };
  await tap("暫停");
  await tap("存檔");
  await tap("空地新園");
  const add = async (tab, name, tile) => {
    await tap(tab);
    await tap(name);
    await point(tile);
  };
  await add("地景", "池塘 $80", 99);
  await add("照護", "食臺 $90", 97);
  await add("照護", "異齒龍 $760", 98);
  const base = await state();
  await tap("建造");
  await tap("棲地富化");
  await tap("滾筒益智盒 $110");
  await point(99);
  assert.equal(await p.getByRole("alert").count(), 1);
  await tap("重新選址");
  await point(113);
  assert.deepEqual(await state(), base);
  await tap("確認滾筒益智盒");
  const built = await state();
  assert.equal(built.cash, base.cash - 110);
  assert.equal(built.enrichment[113].kind, "滾筒益智盒");
  await snap("built");
  await tap("繼續");
  await p.waitForFunction(() => lab.world().animals[0].action === "撥動滾筒");
  await tap("暫停");
  await snap("using");
  console.log("滾筒互動剩餘", (await state()).animals[0].timer);
  await tap("繼續");
  await p.waitForFunction(() => {
    const a = lab.world().animals[0];
    return (
      a.play &&
      Math.abs((a.p % 15) - 8) + Math.abs(Math.floor(a.p / 15) - 7) >= 2
    );
  });
  await tap("暫停");
  const used = await state();
  assert.ok(used.animals[0].p !== 113 && used.animals[0].path[0] !== 113);
  assert.equal(used.enrichment[113].uses, 1);
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), used);
  await tap("照護");
  await tap("棲地富化");
  await tap("維護 $25");
  await tap("確認維護");
  assert.equal((await state()).enrichment[113].serviced, 1);
  await tap("建造");
  await tap("棲地富化");
  await tap("拆卸 $10");
  await tap("確認拆卸");
  assert.equal((await state()).enrichment, undefined);
  await tap("建造");
  await tap("撤銷");
  assert.equal((await state()).enrichment[113].serviced, 1);
  assert.deepEqual(errors, []);
  console.log(
    "PASS 觸控從空地引進、拒絕錯址、使用滾筒、讀回磨耗、維護、拆卸與撤銷",
  );
} finally {
  await browser.close();
}
