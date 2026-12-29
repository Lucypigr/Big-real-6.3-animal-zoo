import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/cruise-touch";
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
  p.setDefaultTimeout(90000);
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
  // Run normal simulation ticks outside the renderer to skip waiting on SwiftShader.
  const advance = async (f) => {
    const w = await state();
    for (let n = 0; n < 2400 && !f(w); n++) tick(w);
    assert.ok(f(w), JSON.stringify(w.society));
    await p.evaluate((s) => {
      const start = lab.frames.length;
      Object.assign(lab.world(), s);
      window.waitFrame = start + 3;
    }, w);
    await p.waitForFunction(() => lab.frames.length >= window.waitFrame);
    return w;
  };
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length >= 3);
  await tap("暫停");
  await tap("存檔");
  await tap("空地新園");
  const blank = await state();
  await tap("建造");
  await tap("雙岸羚谷");
  const bounds = await p.locator("section canvas").boundingBox();
  assert.ok(
    bounds && Math.abs(bounds.width - bounds.height) < 1 && bounds.height < 300,
  );
  await shot("quote");
  assert.deepEqual(await state(), blank);
  await tap(/水岸遊船方案 \$5253/);
  const park = await state();
  assert.equal(park.cash, 747);
  await tap("建造");
  await tap("撤銷");
  assert.deepEqual(await state(), blank);
  await tap("建造");
  await tap("重做");
  assert.deepEqual(await state(), park);
  await tap("營運");
  await tap("開園");
  await tap("營運");
  await p.setViewportSize({ width: 844, height: 390 });
  await tap("全園");
  const busy = await advance((w) => w.time >= 600 && w.boat.line.riders.length);
  assert.ok(busy.keeper.delivered && busy.sales && busy.views);
  await p.screenshot({ path: out + "/park.jpg" });
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), busy);
  assert.ok(busy.boat.served);
  await tap("營運");
  await tap("園區氣象");
  await tap("啟用四季循環");
  await p.getByText(/林相/).first().waitFor();
  await tap("返回營運");
  await tap("營運");
  // Hold the park, camera and population fixed to compare seasonal lighting and foliage.
  const tint = () =>
    p.evaluate(() =>
      lab.v.scene.getMaterialByName("a0ae84").diffuseColor.asArray(),
    );
  const colours = [];
  for (const day of [1, 4, 7, 10]) {
    await p.evaluate((d) => {
      lab.world().time = d * 600 + 100;
      window.waitFrame = lab.frames.length + 3;
    }, day);
    await p.waitForFunction(() => lab.frames.length >= window.waitFrame);
    colours.push(await tint());
    await p.screenshot({ path: out + "/day" + day + ".jpg" });
  }
  console.log(colours);
  assert.ok(colours[2][0] > colours[1][0]);
  await tap("營運");
  await tap("園區氣象");
  await tap("停止四季循環");
  await p.waitForFunction(() => !lab.world().climate);
  assert.ok(Math.abs((await tint())[0] - 160 / 255) < 0.001);
  assert.deepEqual(errors, []);
  console.log("PASS", busy.time, busy.cash, busy.views, busy.keeper.delivered);
} finally {
  await b.close();
}
