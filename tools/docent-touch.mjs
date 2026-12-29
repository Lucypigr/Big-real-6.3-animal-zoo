import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/docent-touch";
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
    assert.ok(f(w), JSON.stringify(w.docent));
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
    await tap("現場導覽");
  };
  const scene = async (name) => {
    await p.waitForFunction(() => lab.v.scene.isReady());
    await p.screenshot({ path: out + "/" + name + ".jpg" });
  };
  await enter();
  await tap("設置研究站 $260");
  await tap("聘導覽員 $100");
  await tap("開始導覽");
  assert.equal((await state()).docent.duty, false);
  await tap("加入觀景臺 8,4");
  await tap("開始導覽");
  await tap("跟隨導覽員");
  const path = await advance((w) => w.time >= 34);
  assert.ok(path.docent.staff.path.length);
  await scene("route");
  const lesson = await advance((w) => w.time >= 100);
  assert.equal(lesson.docent.staff.p, 52);
  assert.equal(lesson.docent.income, 0);
  await scene("class");
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), lesson);
  const earned = await advance((w) => w.time >= 500);
  assert.ok(earned.docent.income > 0);
  assert.ok(earned.institute.points > 0);
  await enter();
  await shot("result");
  await tap("停止導覽");
  const home = await advance((w) => w.docent.staff.p === 7);
  assert.equal(home.docent.duty, false);
  await tap("加印 8 份 $24");
  await tap("改為公益場");
  await tap("開始導覽");
  await p.setViewportSize({ width: 844, height: 390 });
  const free = await advance((w) => w.docent.books < home.docent.books + 8);
  assert.equal(free.docent.income, earned.docent.income);
  await shot("free");
  assert.deepEqual(errors, []);
  console.log("PASS", free.docent);
} finally {
  await b.close();
}
