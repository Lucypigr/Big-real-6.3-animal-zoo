import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/marketing-touch";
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
    assert.ok(f(w), JSON.stringify(w.campaign));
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
  const enter = async (fee) => {
    await tap("營運");
    await tap("門票設定");
    await tap("門票 $" + fee);
    await tap("物種招客");
  };
  await enter(55);
  await tap("灣鱷 原價邀請");
  const denied = await advance((w) => w.time >= 68);
  assert.ok(denied.campaign.waves.some((a) => a.status === "超價"));
  await shot("denied");
  await tap("停止發券");
  await tap("返回票價");
  await tap("門票 $35");
  await tap("物種招客");
  await tap("灣鱷 折 $10");
  const mid = await advance((w) => w.time >= 210);
  assert.ok(mid.campaign.waves.some((a) => a.fee === 25));
  await shot("mid");
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), mid);
  const end = await advance((w) => w.time >= 1200);
  assert.ok(end.campaign.seen > 0);
  assert.equal(end.campaign.cost, 150);
  await enter(35);
  await shot("result");
  await p.setViewportSize({ width: 844, height: 390 });
  await shot("wide");
  assert.deepEqual(errors, []);
  console.log("PASS", end.campaign);
} finally {
  await b.close();
}
