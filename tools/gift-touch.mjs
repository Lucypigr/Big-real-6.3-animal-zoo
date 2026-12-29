import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/gift-touch";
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
    assert.ok(f(w), JSON.stringify(w.retail));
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
  const retail = async () => {
    await tap("營運");
    await tap("禮品店營運");
  };
  const shop = async () => {
    await retail();
    await tap("禮品店 (7,3)");
  };
  await retail();
  await tap("興建禮品店 (7,3) $320");
  await tap("招募櫃員 $55");
  assert.ok((await state()).land[36].gift.open);
  await tap("近看門面");
  await p.setViewportSize({ width: 844, height: 390 });
  const during = await advance((w) => w.land[36].service === 17);
  await p.screenshot({ path: out + "/front.jpg" });
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), during);
  await shop();
  await tap("查看櫃檯");
  const served = await advance(
    (w) => w.retail.income > 0 && w.land[36].service === 17,
  );
  assert.equal(served.retail.income, served.retail.cards * 15);
  await p.screenshot({ path: out + "/counter.jpg" });
  const broken = await advance(
    (w) => w.land[36].gift.wear === 12 && !w.guests.some((g) => g.goal === 36),
  );
  assert.equal(broken.retail.income, 180);
  await p.setViewportSize({ width: 390, height: 844 });
  await shop();
  await shot("broken");
  await tap("外包檢修 $40");
  await tap("動物木雕 $25");
  assert.equal((await state()).land[36].gift.product, "動物木雕");
  await tap("查看櫃檯");
  const restored = await advance((w) => w.retail.carvings > 0);
  assert.equal(restored.retail.income, 205);
  await shop();
  await shot("restored");
  assert.deepEqual(errors, []);
  console.log(
    "PASS",
    during.time,
    served.time,
    broken.time,
    restored.time,
    restored.retail,
  );
} finally {
  await b.close();
}
