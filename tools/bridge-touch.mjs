import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT || "/tmp/bridge-stills";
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
  p.setDefaultTimeout(30000);
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  const ready = () => p.waitForFunction(() => window.lab?.frames.length > 2);
  await ready();
  const by = (name) => p.getByRole("button", { name, exact: true });
  const tap = (name) => by(name).tap();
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
  const base = await state();
  const start = async (stroke, a, b, shape = "矩形") => {
    await tap("地景");
    await tap("區域筆刷");
    await tap(stroke);
    await tap(shape);
    await tap("圈選範圍");
    await point(a);
    await point(b);
  };
  await start("蓄水", 20, 69);
  await tap("整區施工 $1600");
  const pond = await state();
  const choose = async (n) => {
    await tap("建造");
    await tap("路線施工");
    await tap("跨水棧橋");
    await tap("從入口起線");
    await point(n);
  };
  await choose(83);
  assert.ok(await p.getByRole("alert").count());
  assert.deepEqual(await state(), pond);
  await tap("重選終點");
  await point(82);
  await tap("預覽路線");
  await snap("bridge");
  assert.deepEqual(await state(), pond);
  await tap("整段施工 $400");
  const built = await state();
  assert.equal(built.land[22].type, "棧橋");
  await tap("建造");
  await tap("撤銷");
  assert.deepEqual(await state(), pond);
  await tap("建造");
  await tap("重做");
  assert.deepEqual(await state(), built);
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), built);
  await tap("全園");
  await choose(82);
  await tap("整橋拆除 $50");
  const cleared = await state();
  assert.deepEqual(cleared.land, pond.land);
  assert.deepEqual(errors, []);
  console.log(
    "PASS 路線施工跨水棧橋、斜向拒絕、預覽、施工、復原、重做、存讀、拆橋還原",
  );
} finally {
  await browser.close();
}
