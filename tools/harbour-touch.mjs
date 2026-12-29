import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/harbour-touch";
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
  p.setDefaultTimeout(120000);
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

  await tap("雙岸羚谷");
  await tap(/雙岸安全港/);
  const initial = await state();
  assert.equal(initial.cash, 257);
  await tap("營運");
  await tap("入口倉");
  await tap("訂六箱 · 18 秒");
  await tap("快運 3 秒 $18");
  assert.equal((await state()).depot.order.remaining, 30);
  await advance(30);
  assert.equal((await state()).depot.stock, 12);
  await shot("order");
  await tap("查看入口倉");
  await p.setViewportSize({ width: 844, height: 390 });
  await p.waitForFunction(() =>
    lab.v.scene.getMeshByName("入口倉・裝卸棚")?.isEnabled(),
  );
  await p.screenshot({ path: out + "/dock.jpg" });
  await tap("存檔");
  await tap("空地新園");
  await tap("建造");
  await tap("雙岸羚谷");
  await tap(/雙岸安全港/);
  await tap("營運");
  await tap("開園");
  await tap("營運");
  await advance(234);
  const risk = await state();
  assert.ok(risk.boat.line.riders.length);
  await tap("營運");
  await tap("安全中心");
  await tap("封園演練");
  await tap("試算疏散風險");
  await p
    .getByText(/最低現金/)
    .first()
    .waitFor();
  assert.deepEqual(await state(), risk);
  await p.locator("section").evaluate(el=>{el.scrollTop+=42});
  await shot("risk");
  await tap("確認演練");
  assert.equal((await state()).boat.line.mode, "召回");
  await advance(150);
  await shot("response");
  await tap("存檔");
  await tap("存入甲");
  const snapshot = await state();
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), snapshot);
  await advance(321);
  const done = await state();
  assert.equal(done.shelters.sheltered, 8);
  assert.equal(done.cash, -201);
  await tap("營運");
  await tap("帳本與貸款");
  await tap("借款 $600");
  await tap("確認借入 $600");
  await tap("返回營運");
  await tap("開園");
  await tap("觀光船");
  await tap("開放乘船");
  await advance(300);
  const returning=await state();
  assert.equal(returning.boat.served,0);
  assert.equal(returning.boat.income,0);
  assert.equal(returning.boat.line.riders.length,1);
  await advance(11);
  assert.equal((await state()).boat.income,0);
  await advance(1);
  assert.equal((await state()).boat.served,1);
  assert.equal((await state()).boat.income,8);
  await advance(1);
  assert.equal((await state()).boat.income,8);
  assert.deepEqual(errors, []);
  console.log("PASS");
} finally {
  await b.close();
}
