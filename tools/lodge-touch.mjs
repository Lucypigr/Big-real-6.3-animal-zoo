import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/lodge-touch";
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
  await tap(/含管理方案 \$4813/);
  const park = await state();
  await tap("建造");
  await tap("雙岸擴建");
  await shot("cost");
  await tap("建造湖畔旅宿與氣球");
  const next = await state();
  assert.equal(next.cash, 347);
  await tap("建造");
  await tap("撤銷");
  assert.deepEqual(await state(), park);
  await tap("建造");
  await tap("重做");
  assert.deepEqual(await state(), next);
  await tap("營運");
  await tap("開園");
  await tap("營運");
  await p.setViewportSize({ width: 844, height: 390 });
  await tap("全園");
  const busy = await advance(
    (w) =>
      w.balloon.line.elapsed === 45 &&
      w.guests.some((g) => g.outing?.room?.arrived),
  );
  await shot("flight");
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), busy);
  const end = await advance(
    (w) =>
      w.balloon.served > busy.balloon.served &&
      w.inns.income > busy.inns.income,
  );
  assert.deepEqual(errors, []);
  console.log("PASS", busy.time, end.time, end.balloon.served, end.inns.income);
} finally {
  await b.close();
}
