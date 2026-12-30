import { demo, edit } from "../src/world.ts";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT || "/tmp/risk-touch";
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
  p.setDefaultTimeout(45000);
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
  await p.goto((process.env.URL || "http://127.0.0.1:4300") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 2);
  await tap("暫停");
  await tap("存檔");
  await tap("細吻魚龍繁育池");
  const before = await state();
  async function dig() {
    await tap("地景");
    await tap("池塘 $80");
    const [x, y] = await p.evaluate(() => {
      const { v } = lab,
        a = v.position(155);
      const r = a.constructor.Project(
        a,
        v.cam.getWorldMatrix().constructor.Identity(),
        v.scene.getTransformMatrix(),
        v.cam.viewport.toGlobal(innerWidth, innerHeight),
      );
      return [r.x, r.y];
    });
    console.log(x, y);
    await p.touchscreen.tap(x, y);
    await p.getByText(/補給將中斷/).waitFor({ timeout: 10000 });
    assert.match(await p.locator("section").innerText(), /食臺 J8/);
  }
  await dig();
  assert.match(await p.locator("output").innerText(), /尚未扣款/);
  await shot("danger");
  await tap("取消施工");
  assert.deepEqual(await state(), before);
  await dig();
  await tap("施工並加門 $125");
  const done = await state();
  assert.equal(done.cash, before.cash - 125);
  assert.equal(done.land[155].type, "池塘");
  assert.equal(done.land[69].type, "工作門");
  await tap("建造");
  await tap("撤銷");
  assert.deepEqual(await state(), before);
  await dig();
  await tap("接受斷路，僅施工 $80");
  assert.equal((await state()).cash, before.cash - 80);
  await tap("存檔");
  await tap("存入甲");
  await tap("載入甲");
  await p.setViewportSize({ width: 844, height: 390 });
  await tap("營運");
  await tap("補給通道檢查");
  assert.match(await p.locator("#accessPlan").innerText(), /門 J5 → 食臺 J8/);
  await shot("repair");
  await tap("加裝 1 扇門 $45");
  assert.deepEqual(await state(), done);
  const old = demo("虹鱒");
  for (const cell of [99, 100, 115, 126, 127, 128, 129])
    assert.equal(edit(old, cell, "池塘"), "");
  await p.evaluate(
    (world) =>
      localStorage.setItem(
        "biosphere.1.乙",
        JSON.stringify({ world, date: "2026-12-30" }),
      ),
    old,
  );
  await tap("存檔");
  await tap("載入乙");
  await tap("營運");
  await tap("補給通道檢查");
  await p
    .getByRole("button", { name: "修復 J8 岸路 $90" })
    .scrollIntoViewIfNeeded();
  await shot("bank");
  await tap("修復 J8 岸路 $90");
  const repaired = await state();
  assert.equal(repaired.cash, old.cash - 90);
  assert.equal(repaired.land[115].type, "草地");
  assert.equal(repaired.land[85].type, "池塘");
  await tap("地景");
  await tap("撤銷");
  assert.deepEqual(await state(), old);
  assert.deepEqual(errors, []);
  console.log("PASS", before.cash, done.cash);
} finally {
  await b.close();
}
