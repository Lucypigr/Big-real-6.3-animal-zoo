import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/cleaning-touch";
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
    assert.ok(f(w), JSON.stringify(w.cleaning));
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
    await tap("環境清潔");
  };
  const scene = async (name) => {
    await p.waitForFunction(() => lab.v.scene.isReady());
    await p.screenshot({ path: out + "/" + name + ".jpg" });
  };
  if (process.env.COMBINE) {
    await tap("營運");
    await tap("禮品店營運");
    await tap("興建禮品店 (7,3) $320");
    await tap("招募櫃員 $55");
    await tap("近看門面");
    await enter();
    await tap("啟用清潔計畫");
    await tap(/^禮品店 /);
    await tap("設分類桶 $32");
    await tap("返回清潔");
    await advance(w=>w.time===250);
    await tap("聘清潔員 $80");
    await tap("開啟順路清運");
    await tap(/^茶屋 /);
    await tap("優先清掃");
    await tap("返回清潔");
    await tap("跟隨清潔員");
    const mid = await advance(w=>w.cleaning.staff.collecting && w.cleaning.staff.t>0);
    assert.equal(mid.cleaning.staff.job,36);
    assert.equal(mid.cleaning.staff.loose,6);
    await scene("walk");
    await tap("存檔");
    await tap("存入甲");
    await tap("空地新園");
    await tap("存檔");
    await tap("載入甲");
    assert.deepEqual(await state(),mid);
    await enter();
    await shot("second");
    await tap("改回單站清運");
    await tap("跟隨清潔員");
    const loaded=await advance(w=>w.cleaning.extraStops===1);
    assert.equal(loaded.cleaning.staff.sorted,2);
    assert.equal(loaded.cleaning.trips,0);
    await scene("loaded");
    await p.setViewportSize({width:844,height:390});
    const paid=await advance(w=>w.cleaning.trips===1);
    assert.equal(paid.cleaning.disposed,6);
    assert.equal(paid.cleaning.recycled,2);
    assert.equal(paid.finance.totals.maintenance,loaded.finance.totals.maintenance+34);
    await enter();
    await shot("result");
    await tap("開啟順路清運");
    assert.ok((await state()).cleaning.combine);
    assert.deepEqual(errors,[]);
    console.log("PASS",mid.time,loaded.time,paid.time);
  } else {
  await enter();
  await tap("啟用清潔計畫");
  await tap(/^茶屋 /);
  await tap("設分類桶 $32");
  const dirty = await advance((w) => w.time >= 600);
  assert.ok(dirty.reviews.some((v) => v.dirty));
  assert.equal(dirty.cleaning.sites[50].sorted, 6);
  await shot("dirty");
  await tap("前往現場");
  await scene("floor");
  await enter();
  await tap("聘清潔員 $80");
  await tap(/^茶屋 /);
  await tap("優先清掃");
  await tap("返回清潔");
  await tap("跟隨清潔員");
  const walking = await advance(
    (w) =>
      w.cleaning.staff.path.length > 0 &&
      w.cleaning.staff.p !== 7 &&
      w.cleaning.staff.t > 0,
  );
  await scene("staff");
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), walking);
  await p.setViewportSize({ width: 844, height: 390 });
  await enter();
  const done = await advance(
    (w) => w.cleaning.trips >= 3 && w.cleaning.recycled > 0,
  );
  await shot("done");
  assert.ok(done.cleaning.disposed > 0);
  await tap(/^茶屋 /);
  await tap("前往現場");
  await scene("swept");
  assert.deepEqual(errors, []);
  console.log("PASS", done.cleaning);
  }
} finally {
  await b.close();
}
