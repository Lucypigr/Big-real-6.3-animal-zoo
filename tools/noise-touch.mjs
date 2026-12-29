import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/noise-touch";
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
    assert.ok(f(w), JSON.stringify(w.quiet));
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
  await tap("示範園");
  const enter = async () => {
    await tap("營運");
    await tap("園區熱圖");
    await p.getByLabel("熱圖圖層").selectOption("噪音");
  };
  await enter();
  await tap("啟用噪音模擬");
  await tap("返回營運");
  const loud = await advance((w) => w.time === 250);
  assert.ok(loud.animals[0].tension >= 25);
  await tap("園區熱圖");
  await p.getByLabel("熱圖圖層").selectOption("噪音");
  await p.getByLabel("定位問題").selectOption("a1");
  await shot("source");
  await tap("設安靜區 $45 · 8・4");
  const paid = await state();
  assert.deepEqual(paid.quiet.zones, [52]);
  assert.equal(paid.cash, loud.cash - 45);
  await tap("停用並清除壓力");
  assert.match(await p.locator(".survey-controls").innerText(), /請先撤/);
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), paid);
  const quiet = await advance((w) => w.time === 310);
  assert.ok(!quiet.animals[0].tension);
  await advance((w) => w.time === 1170);
  await enter();
  await tap(/定位未涵蓋聲源 6・4/);
  assert.equal(await p.getByLabel("定位問題").inputValue(), "50");
  await shot("hot");
  await tap("設安靜區 $45 · 6・4");
  assert.deepEqual((await state()).quiet.zones, [52, 50]);
  await tap("撤下告示 · 6・4");
  await p.getByLabel("定位問題").selectOption("52");
  await p.setViewportSize({ width: 844, height: 390 });
  await shot("quiet");
  await tap("撤下告示 · 8・4");
  await tap("停用並清除壓力");
  assert.equal((await state()).quiet, undefined);
  assert.deepEqual(errors, []);
  console.log(
    "PASS",
    loud.animals[0].tension,
    paid.cash,
    quiet.animals[0].tension ?? 0,
  );
} finally {
  await b.close();
}
