import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/profits-touch";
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
    assert.ok(f(w), JSON.stringify(w.finance));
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
  await tap("多園區");
  await tap("開設分園");
  await tap("蘆灣濕地");
  await tap("撥款 $500");
  const snapshots = await advance((w) => w.time >= 748);
  assert.equal(snapshots.peers[0].finance.totals.received, 500);
  const reports = async () => {
    await tap("營運");
    await tap("帳本與貸款");
    await tap("跨園損益");
  };
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), snapshots);
  await reports();
  const text = () => p.locator("section").innerText();
  assert.match(await text(), /分園 1 · 蘆灣濕地/);
  await shot("parks");
  await tap("分析 分園 1 · 蘆灣濕地");
  assert.match(await text(), /淨撥入 \$500/);
  assert.match(await text(), /收支淨額 \$0/);
  await tap("跨園總覽");
  await tap("分析 霧溪谷本園");
  await tap("逐日核帳");
  assert.match(await text(), /月帳與 2 筆日帳相符/);
  await shot("days");
  await tap("設施");
  assert.match(await text(), /茶 \$/);
  await shot("sites");
  await tap("按日比較");
  await tap("往前一日");
  assert.match(await text(), /淨撥入 −\$500/);
  await p.setViewportSize({ width: 844, height: 390 });
  await tap("成本");
  await shot("costs");
  assert.deepEqual(await state(), snapshots);
  assert.deepEqual(errors, []);
  console.log(
    "PASS",
    snapshots.time,
    snapshots.cash,
    snapshots.tickets,
    snapshots.sales,
  );
} finally {
  await b.close();
}
