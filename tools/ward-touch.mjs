import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/ward-touch";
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
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length >= 3);
  await tap("暫停");
  const open = async () => {
    await tap("營運");
    await tap("獸醫巡診");
  };
  await open();
  await tap("聘請獸醫 $120");
  await tap("個體名單");
  await tap("灣鱷 #1");
  const before = await state();
  await tap("全區休養 $80");
  assert.equal((await state()).cash, before.cash - 80);
  await tap("確認結案");
  assert.ok((await state()).vet.ward);
  await shot("waiting");
  await advance(600);
  const during = await state();
  assert.equal(during.vet.ward.examined.length, 1);
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual((await state()).vet, during.vet);
  await advance(600);
  await p.setViewportSize({ width: 844, height: 390 });
  await open();
  await tap("休養區進度");
  await shot("ready");
  await tap("確認結案");
  const after = await state();
  assert.equal(after.vet.ward, undefined);
  assert.equal(after.vet.clearance[2], after.time);
  await tap("個體名單");
  await tap("灣鱷 #2");
  await shot("done");
  await tap("返回營運");
  await tap("園區熱圖");
  await p.getByLabel("熱圖圖層").selectOption("檢疫");
  await p.getByLabel("定位問題").selectOption("a2");
  assert.match(await p.locator("#spot").innerText(), /灣鱷 #2.*已防護/);
  await shot("heat");
  await tap("前往獸醫");
  assert.match(await p.locator("section").innerText(), /灣鱷 #2.*健康/);
  assert.deepEqual(errors, []);
  console.log("PASS", after.vet.checks, after.vet.clearance);
} finally {
  await b.close();
}
