import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/market165";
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
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  p.on("dialog", (d) => d.accept());
  p.setDefaultTimeout(60000);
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
    assert.ok(f(w), JSON.stringify(w.keeper));
    await p.evaluate((s) => {
      const start = lab.frames.length;
      Object.assign(lab.world(), s);
      window.waitFrame = start + 3;
    }, w);
    await p.waitForFunction(() => lab.frames.length >= window.waitFrame);
    return w;
  };
  const settle = () =>
    p.evaluate(async () => {
      for (let i = 0; i < 5; i++) await new Promise(requestAnimationFrame);
    });
  await p.goto((process.env.URL || "http://localhost:4187") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 2);
  const menu = async (...steps) => {
    for (const step of steps) await tap(step);
  };
  await menu("暫停", "更多", "示範園區", "東溪市集園", "全園");
  const initial = await state();
  assert.equal(initial.land.length, 2025);
  await menu(
    "營運",
    "員工與後勤",
    "補給排程",
    "巡迴補給 $180",
    "批次派送 11 站",
    "順路試算",
  );
  const sorted = await state();
  assert.equal(sorted.cash, initial.cash - 180);
  assert.deepEqual(
    [sorted.keeper.requested, ...sorted.keeper.backlog],
    [50, 96, 58, 319, 276, 945, 949, 1026, 1187, 706, 1191],
  );
  await shot("schedule");
  await tap("關閉面板");
  const stop = await advance((w) => w.keeper.job === 945 && w.keeper.work > 0);
  assert.equal(stop.keeper.p, 975);
  await p.setViewportSize({ width: 844, height: 390 });
  await menu("營運", "員工與後勤", "補給通道檢查", "茶屋 AE4 · 後門卸貨 AE6");
  await settle();
  await shot("market");
  await menu("更多", "存檔", "存入甲", "載入甲");
  assert.equal((await state()).keeper.p, 975);
  await advance((w) => w.keeper.delivered >= 11);
  await menu("建造", "園區擴地", /^C1 ·/);
  await settle();
  await shot("district");
  assert.deepEqual(errors, []);
  console.log("passed");
} finally {
  await b.close();
}
