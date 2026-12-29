import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT || "/tmp/training-touch";
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  p.setDefaultTimeout(120000);
  const tap = async (name) => {
    console.log(String(name));
    await p
      .getByRole("button", { name, exact: typeof name === "string" })
      .tap();
  };
  const state = () => p.evaluate(() => lab.world());
  const snap = (name) => p.screenshot({ path: out + "/" + name + ".jpg" });
  await p.goto(process.env.URL + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 3);
  await tap("暫停");
  await tap("存檔");
  await tap("空地新園");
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
  const book = async () => {
    await tap("營運");
    await tap("實習手冊");
  };
  const next = () => tap("下一課");
  const done = () =>
    p.waitForFunction(() => !lab.world().institute.current.due);
  try {
    await book();
    await tap("練習鏡頭");
    await tap("放大");
    await book();
    await next();
    await tap("預覽雙狐繁育園");
    await tap(/興建第 1 期/);
    await book();
    await next();
    await next();
    await tap("前往補料");
    await tap("補料 $35");
    await point(65);
    assert.ok((await state()).training.feed);
    await book();
    await next();
    await snap("funding");
    await tap("前往營運");
    await tap("聘請補給員");
    await tap("開園");
    await tap("1×");
    await tap("2×");
    await tap("繼續");
    await p.waitForFunction(
      () => lab.world().cash >= 850 && lab.world().sales > 0,
    );
    await tap("實習手冊");
    await tap("前往研究站");
    await tap("設置研究站 $260");
    await tap("園內");
    await tap("赤狐圖鑑");
    await tap("救援 $65");
    await done();
    await tap("檢疫 $40");
    await done();
    if ((await state()).institute.current.phase === "待治療") {
      await tap("康復 $55");
      await done();
    }
    await tap("原棲地放歸");
    await book();
    await next();
    await next();
    await next();
    await tap("前往配對");
    await tap(/赤狐 1 · 雌 · 成年/);
    await tap("與 雄 2 配對");
    await p.waitForFunction(() => lab.world().animals.some((a) => a.parents));
    await book();
    await next();
    await next();
    await tap("前往安全中心");
    await tap("聘請保全 $90");
    await tap("封園演練");
    await tap("確認演練");
    await p.waitForFunction(() => lab.world().watch.report);
    await tap("暫停");
    await tap("返回營運");
    await tap("開園");
    await tap("實習手冊");
    await p.getByText(/全課完成 · 園長實習結業/).waitFor();
    await snap("complete");
    const end = await state();
    assert.deepEqual(end.training.skipped, []);
    await tap("存檔");
    await tap("存入甲");
    await tap("空地新園");
    await tap("存檔");
    await tap("載入甲");
    assert.deepEqual(await state(), end);
    assert.deepEqual(errors, []);
    console.log(end.time, end.training, end.cash, end.sales, end.views);
  } catch (e) {
    console.log(
      await p
        .locator("section")
        .innerText()
        .then((s) => s.slice(0, 350)),
    );
    await snap("error");
    throw e;
  }
} finally {
  await b.close();
}
