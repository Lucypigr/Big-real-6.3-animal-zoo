import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/bond-touch";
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
  await tap("旋角羚園");
  const enter = async () => {
    await tap("營運");
    await tap("動物清單");
    await tap("同伴關係");
  };
  await enter();
  await tap("啟用同伴關係");
  await tap("追蹤個體");
  const once = await advance((w) => w.time === 441);
  assert.equal(once.society.links["1-2"].visits, 1);
  assert.equal(once.animals[0].contact.peer, 2);
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), once);
  const twice = await advance((w) => w.time === 446);
  assert.equal(twice.society.links["1-2"].visits, 2);
  await enter();
  await shot("menu");
  await p.getByLabel("觀察個體").selectOption("2");
  await tap(/熟伴 #1/);
  await p.waitForFunction(() => lab.v.companion === 1);
  await p.setViewportSize({ width: 844, height: 390 });
  await p.waitForTimeout(1400);
  await p.screenshot({ path: out + "/pair.jpg" });
  await enter();
  await tap("停用並保留關係");
  const off = await state();
  assert.equal(off.society.active, false);
  assert.deepEqual(off.society.links, twice.society.links);
  assert.deepEqual(errors, []);
  console.log("PASS", off.society);
} finally {
  await b.close();
}
