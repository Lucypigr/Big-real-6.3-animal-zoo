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
} finally {
  await b.close();
}
