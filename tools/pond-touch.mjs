import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/pond-touch";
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
  // Accelerate only the waits. Use the authoritative simulation for every tick.
  const advance = async (n) => {
    const w = await state();
    for (let i = 0; i < n; i++) tick(w);
    await p.evaluate((snapshot) => {
      Object.assign(lab.world(), snapshot);
      lab.v.rebuild();
    }, w);
  };
  await p.goto((process.env.URL || "http://127.0.0.1:4299") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length >= 3);
  await tap("暫停");
  await tap("存檔");
  await tap("細吻魚龍繁育池");
  const open = async () => {
    await tap("營運");
    await tap("繁育與家譜");
    await tap("細吻魚龍 1 · 雌 · 成年");
    await tap("試算擴池 4 格 · $320");
  };
  const initial = await state();
  await open();
  assert.match(await p.locator("section").innerText(), /尚缺 \$45/);
  await tap("返回繁育");
  assert.deepEqual(await state(), initial);
  await tap("追蹤個體");
  await advance(180);
  const before = await state();
  await open();
  await shot("plan");
  await tap("換方向");
  await tap("返回繁育");
  assert.deepEqual(await state(), before);
  await tap("試算擴池 4 格 · $320");
  await tap("確認擴池 $320");
  const after = await state();
  assert.equal(after.cash, before.cash - 320);
  await tap("與 雄 2 配對");
  assert.equal((await state()).animals[0].brood.sire, 2);
  await tap("追蹤個體");
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  await advance(1300);
  const end = await state();
  assert.equal(end.animals[3].parents.dam, 1);
  assert.equal(end.animals[3].parents.sire, 2);
  await p.setViewportSize({ width: 844, height: 390 });
  await tap("營運");
  await tap("繁育與家譜");
  await shot("birth");
  assert.deepEqual(errors, []);
  console.log("PASS", before.cash, after.cash, end.time, end.animals[3].health);
} finally {
  await b.close();
}
