import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/incidents-touch";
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
    assert.ok(f(w), JSON.stringify(w.incidents));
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
  await tap("營運");
  await tap("安全中心");
  await tap("事故調查");
  await tap("啟用事故簿");
  await tap("園區氣象");
  await tap("風暴演練 30 秒");
  await advance((w) => w.hazards.completed === 1);
  await tap("事故調查");
  assert.match(await text(), /風暴演練/);
  await shot("case");
  await tap("調查風暴 $60");
  const saved = await advance((w) => w.incidents.studies.風暴.work >= 50);
  assert.match(await text(), /50%/);
  await shot("review");
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), saved);
  await advance((w) => w.incidents.studies.風暴.done);
  await tap("營運");
  await tap("園區氣象");
  await tap("事故調查");
  await tap("電網防突波 $165");
  assert.match(await text(), /已改善/);
  await shot("done");
  await tap("園區氣象");
  await tap("風暴演練 30 秒");
  assert.match(await text(), /磨耗 \+750/);
  const final = await advance((w) => w.hazards.completed === 2);
  assert.equal(final.incidents.history.length, 2);
  await p.setViewportSize({ width: 844, height: 390 });
  await tap("事故調查");
  await tap("較早案件");
  assert.match(await text(), /2 \/ 2/);
  await shot("wide");
  assert.deepEqual(errors, []);
  console.log("PASS", final.time, final.incidents.history);
} finally {
  await b.close();
}
