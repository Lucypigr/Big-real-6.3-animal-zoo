import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/trends-touch";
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
    assert.ok(f(w), JSON.stringify(w.trends));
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
  const text = () => p.locator("section").innerText();
  const open = async () => {
    await tap("營運");
    await tap("多園區");
    await tap("策略年鑑");
  };
  await tap("營運");
  await tap("多園區");
  await tap("開設分園");
  await tap("蘆灣濕地");
  await tap("返回園區清單");
  await tap("策略年鑑");
  await tap("啟用策略年鑑");
  await advance((w) => w.time === 600);
  await tap("分析 霧溪谷本園");
  await tap("策略影響");
  await tap("新票價 $55");
  await tap("新委託 · 救護增援");
  const saved = await advance((w) => w.time === 1200);
  assert.equal(saved.district.policy, "救護增援");
  assert.ok(saved.pricing.declined > 0);
  assert.equal(saved.peers[0].time, 0);
  await shot("price");
  await tap("營運趨勢");
  assert.match(await text(), /較上期/);
  await shot("period");
  await tap("存檔");
  await tap("存入甲");
  assert.ok(
    await p.evaluate(() =>
      Object.keys(localStorage).some((k) => k.endsWith("甲")),
    ),
    await p.locator("body").innerText(),
  );
  await tap("空地新園");
  assert.equal((await state()).time, 0, await p.locator("body").innerText());
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), saved);
  await tap("營運");
  await tap("多園區");
  await tap("分園 1 · 蘆灣濕地");
  await tap("切換至分園 1 · 蘆灣濕地");
  const current = await advance((w) => w.time === 600);
  assert.equal(current.peers[0].time, 1200);
  await open();
  assert.match(await text(), /尚未到期/);
  await tap("前一日");
  assert.match(await text(), /蘆灣濕地/);
  await shot("both");
  await p.setViewportSize({ width: 844, height: 390 });
  await tap("按月");
  assert.match(await text(), /部分 60 秒/);
  await shot("wide");
  assert.deepEqual(errors, []);
  console.log(
    "PASS",
    saved.trends.days[0].entered,
    saved.pricing.declined,
    current.time,
  );
} finally {
  await b.close();
}
