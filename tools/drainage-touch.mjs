import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/drainage-touch";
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
    assert.ok(f(w), JSON.stringify(w.drainage));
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
    await tap("雨水排水");
  };
  const scene = async (name) => {
    await p.waitForFunction(() => lab.v.scene.isReady());
    await p.screenshot({ path: out + "/" + name + ".jpg" });
  };
  await tap("營運");
  await tap("水電管網");
  await tap("簽約啟用 $120");
  await tap("返回營運");
  await tap("降雨 90 秒");
  await tap("雨水排水");
  await tap("啟用雨水排水");
  const flooded = await advance((w) => w.time >= 90);
  assert.equal(flooded.drainage.depth[37], 18);
  await tap("排水熱圖");
  assert.equal(await p.getByLabel("熱圖圖層").inputValue(), "排水");
  await shot("map");
  await tap("前往雨水排水");
  await tap(/^步道 8,3 /);
  await shot("depth");
  await tap("設截水溝 $55");
  await tap("加裝抽水泵 $75");
  await tap("前往步道");
  await scene("wet");
  const active = await advance((w) => w.time >= 150);
  assert.ok(!active.drainage.depth[37]);
  await scene("dry");
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), active);
  const jam = await advance((w) => w.time >= 500);
  assert.equal(jam.drainage.inlets[37].used, 300);
  assert.ok(jam.drainage.depth[37] >= 12);
  await p.setViewportSize({ width: 844, height: 390 });
  await enter();
  await tap(/^步道 8,3 /);
  await shot("jam");
  await tap("清淤 $24");
  const restored = await advance((w) => w.time >= 590);
  assert.ok(!restored.drainage.depth[37]);
  await shot("repair");
  assert.deepEqual(errors, []);
  console.log("PASS", restored.drainage);
} finally {
  await b.close();
}
