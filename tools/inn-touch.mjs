import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/inn-touch";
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
    assert.ok(f(w), JSON.stringify(w.inns));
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
  const open = async () => {
    await tap("營運");
    await tap("林間旅宿");
  };
  const room = async () => {
    await open();
    await tap("管理旅宿 7,2");
  };
  await open();
  await tap("開放分組入園");
  await tap("建驛站 7,2 $240");
  await tap("改建 7,2 $240");
  const full = await advance((w) => w.time >= 390);
  assert.equal(full.land[21].stock, 8);
  assert.equal(full.inns.income, 0);
  await tap("房價 $28");
  await shot("full");
  await tap("查看旅宿");
  await p.waitForFunction(() => lab.v.scene.isReady());
  await p.screenshot({ path: out + "/front.jpg" });
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  const restored = await state();
  assert.equal(restored.inns.sites[21].rate, 28);
  assert.deepEqual(restored.guests, full.guests);
  await room();
  await tap("停止接客");
  await tap("還原驛站");
  assert.ok((await state()).inns.sites[21]);
  const end = await advance((w) => w.time >= 650);
  assert.equal(end.inns.income, 36);
  assert.equal(end.inns.sites[21].budget, 2);
  await shot("result");
  await p.setViewportSize({ width: 844, height: 390 });
  await tap("查看旅宿");
  await p.waitForFunction(() => lab.v.scene.isReady());
  await p.screenshot({ path: out + "/wide.jpg" });
  await room();
  await tap("還原驛站");
  assert.equal((await state()).inns.retired, 36);
  assert.deepEqual(errors, []);
  console.log("PASS", end.inns);
} finally {
  await b.close();
}
