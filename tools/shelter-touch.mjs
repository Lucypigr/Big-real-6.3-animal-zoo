import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/shelter-stills";
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  p.setDefaultTimeout(22000);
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
      window.waitFrame = lab.frames.length + 3;
    }, w);
    await p.waitForFunction(() => lab.frames.length >= window.waitFrame);
  };
  try {
    await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
    await p.waitForFunction(() => window.lab?.frames.length >= 3);
    await tap("暫停");
    await tap("更多");
    await tap("示範園區");

    const point = async (i) => {
      const [x, y] = await p.evaluate((i) => {
        const { v } = lab,
          a = v.position(i);
        const r = a.constructor.Project(
          a,
          v.cam.getWorldMatrix().constructor.Identity(),
          v.scene.getTransformMatrix(),
          v.cam.viewport.toGlobal(innerWidth, innerHeight),
        );
        return [r.x, r.y];
      }, i);
      await p.touchscreen.tap(x, y);
    };

    await tap("示範園");
    await tap("全園");
    await tap("營運");
    await tap("安全中心");
    await tap("聘請保全 $90");
    await tap("分區避難");
    await tap("自選步道");
    await point(37);
    await tap("另選路旁用地 $140");
    await point(38);
    assert.equal((await state()).land[38].wingOf, 37);
    await tap("半徑 10 格");
    assert.equal((await state()).shelters.sites[37].radius, 10);
    await tap("返回安全中心");
    await advance(400);
    const before = await state();
    await tap("封園演練");
    await tap("確認演練");
    await tap("分區避難");
    await tap("避難處 H3");
    await shot("route");
    await advance(250);
    const saved = await state();
    assert.equal(saved.guests.length, 4);
    assert.ok(saved.guests.every((g) => g.p === 37 && g.refuge === 37));
    await tap("查看避難處");
    await p.waitForTimeout(2200);
    await shot("shelter");
    await tap("更多");
    await tap("存檔");
    await tap("存入甲");
    await tap("更多");
    await tap("示範園區");
    await tap("空地新園");
    await tap("更多");
    await tap("存檔");
    await tap("載入甲");
    assert.deepEqual(await state(), saved);
    await advance(380);
    const done = await state();
    assert.equal(done.watch.report.count, before.guests.length);
    assert.equal(done.shelters.sheltered, 4);
    assert.equal(done.guests.length, 0);
    await tap("營運");
    await tap("安全中心");
    await shot("report");
    await tap("分區避難");
    await tap("避難處 H3");
    await tap("拆除避難處 $10");
    assert.equal((await state()).shelters.sites[37], undefined);
    assert.equal((await state()).land[38].wingOf, undefined);
    await tap("營運");
    await tap("開園");
    await advance(100);
    assert.ok((await state()).tickets > before.tickets);
    assert.deepEqual(errors, []);
    console.log(
      "PASS 自選避難處、半徑、演練、實景、留置重載、離所、拆除、重開",
    );
  } catch (e) {
    console.log((await p.locator("body").innerText()).slice(-500));
    await p.screenshot({ path: out + "/failure.jpg" });
    throw e;
  }
} finally {
  await b.close();
}
