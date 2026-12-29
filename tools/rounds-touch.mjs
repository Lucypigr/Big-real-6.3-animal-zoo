import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/rounds-touch";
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
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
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
    assert.ok(f(w), JSON.stringify(w.vet));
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
  const vet = async () => {
    await tap("營運");
    await tap("獸醫巡診");
  };
  await vet();
  await tap("聘請獸醫 $120");
  await tap("改為僅預約");
  await tap("定期巡檢");
  await tap("登記工作區 · 每 3 日");
  await tap("調整 #1");
  await tap("每 1 日巡檢");
  await tap("定期巡檢");
  assert.match(await text(), /每 1 日/);
  assert.match(await text(), /每 3 日/);
  await shot("book");
  await tap("追蹤獸醫");
  const during = await advance(
    (w) => w.vet.target === 1 && w.vet.progress === 10,
  );
  assert.equal(during.vet.checks, 0);
  assert.equal(during.vet.scheduled, true);
  await p.screenshot({ path: out + "/field.jpg" });
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  assert.equal((await state()).time, 0);
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), during);
  const after = await advance((w) => w.vet.rounds[1].checks === 2);
  assert.equal(after.vet.rounds[2].checks, 1);
  assert.equal(after.vet.rounds[1].due, after.time + 600);
  await vet();
  await tap("定期巡檢");
  assert.match(await text(), /2 診/);
  await shot("done");
  await p.setViewportSize({ width: 844, height: 390 });
  await tap("返回值班");
  await tap("病歷");
  await shot("wide");
  assert.deepEqual(errors, []);
  console.log("PASS", after.vet.rounds, after.vet.history);
} finally {
  await b.close();
}
