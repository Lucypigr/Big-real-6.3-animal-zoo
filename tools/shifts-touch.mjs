import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/shifts-touch";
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
    assert.ok(f(w), JSON.stringify(w.shifts));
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
  await tap("營運");
  await tap("環境清潔");
  await tap("啟用清潔計畫");
  await tap("聘清潔員 $80");
  await tap("返回營運");
  const staff = async () => {
    await tap("員工班表");
    await tap("排班 · 清潔員");
  };
  await staff();
  if (process.env.MORALE) {
    await tap("全天");
    await tap("班表規則");
    await tap("收合規則");
    await tap("啟用士氣制");
    await tap("發團隊獎金 $20");
    const first = await state();
    assert.equal(first.shifts.清潔員.morale.awards, 1);
    await tap("發團隊獎金 $20");
    assert.deepEqual(await state(), first);
    await shot("award");
    const low = await advance(w => w.shifts.清潔員.morale.recovering && !w.shifts.清潔員.on && !w.shifts.清潔員.rest);
    await shot("low");
    await tap("存檔");
    await tap("存入甲");
    await tap("空地新園");
    await tap("存檔");
    await tap("載入甲");
    assert.deepEqual(await state(), low);
    await p.setViewportSize({ width: 844, height: 390 });
    await tap("營運");
    await staff();
    const active = await advance(w => w.shifts.清潔員.on && !w.shifts.清潔員.morale.recovering);
    assert.ok(active.cleaning.staff.hours > low.cleaning.staff.hours);
    await shot("active");
    await tap("休息 6 秒");
    assert.equal((await state()).shifts.清潔員.rest, 60);
    assert.deepEqual(errors, []);
    console.log("PASS", low.time, low.shifts.清潔員, active.time, active.shifts.清潔員);
  } else {
    await tap("停班");
    const off = await advance((w) => w.time >= 320);
    assert.ok(off.cleaning.created > 0);
    assert.equal(off.cleaning.staff.hours, 0);
    await shot("off");
    await tap("全天");
    const away = await advance((w) => w.time >= 350);
    assert.notEqual(away.cleaning.staff.p, 7);
    await tap("休息 6 秒");
    const mid = await advance((w) => w.time >= 400);
    assert.ok(mid.shifts.清潔員.closing);
    assert.equal(mid.shifts.清潔員.rest, 60);
    await shot("mid");
    await tap("存檔");
    await tap("存入甲");
    await tap("空地新園");
    await tap("存檔");
    await tap("載入甲");
    assert.deepEqual(await state(), mid);
    await tap("營運");
    await staff();
    const rest = await advance((w) => w.time >= 550);
    assert.equal(rest.cleaning.staff.p, 7);
    assert.ok(rest.cleaning.trips > 0 && rest.shifts.清潔員.rest > 0);
    await shot("rest");
    const active = await advance((w) => w.time >= 600);
    assert.ok(active.cleaning.staff.hours > rest.cleaning.staff.hours);
    assert.equal(active.shifts.清潔員.rest, 0);
    await p.setViewportSize({ width: 844, height: 390 });
    await shot("wide");
    assert.deepEqual(errors, []);
    console.log("PASS", active.shifts, active.cleaning.trips);
  }
} finally {
  await b.close();
}
