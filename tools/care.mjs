import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const out = process.env.OUT;
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  p.setDefaultTimeout(80000);
  await p.goto(process.env.URL + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 3);
  const tap = (name) => p.getByRole("button", { name, exact: true }).tap();
  const shot = (name) => p.screenshot({ path: out + "/" + name + ".jpg" });
  const state = () => p.evaluate(() => lab.world());
  await tap("暫停");
  await tap("存檔");
  await tap("錦鯉池");
  await tap("營運");
  await tap("動物清單");
  await tap("錦鯉 1");
  await tap("活動紀錄");
  assert.match(await p.locator("#journal").innerText(), /尚無紀錄/);
  await tap("照護檢查");
  await p.waitForFunction(() => lab.v.scene.isReady());
  const w = await state();
  assert.match(await p.locator("#care").innerText(), /食臺 .*10 份/);
  await shot("stock");
  await tap("指定送貨");
  assert.equal((await state()).keeper.requested, 80);
  assert.equal((await state()).cash, w.cash);
  await tap("補料 $35");
  const stocked = await state();
  assert.equal(stocked.cash, w.cash - 35);
  assert.equal(stocked.keeper.requested, null);
  assert.equal(stocked.land[80].stock, 20);
  await shot("filled");
  await tap("返回清單");
  await tap("營運");
  await tap("營運");
  await tap("繼續");
  await p.waitForFunction(
    () => lab.world().animals[0].hunger < 20 && lab.world().land[80].stock < 20,
  );
  await tap("暫停");
  await tap("存檔");
  await tap("存入甲");
  const before = await state();
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), before);
  await tap("營運");
  await tap("動物清單");
  await tap("錦鯉 1");
  await tap("活動紀錄");
  assert.match(await p.locator("#journal").innerText(), /進食 · 飢餓 \d+ → 0/);
  assert.equal(
    before.animals[0].journal.filter((e) => e.kind === "進食").length,
    1,
  );
  await p.waitForFunction(() => lab.v.scene.isReady());
  await shot("meal-log");
  await tap("全園");
  assert.equal(await p.locator("section").isVisible(), false);
  await p.setViewportSize({ width: 390, height: 844 });
  await tap("存檔");
  await tap("八景園");
  const park = await state();
  const a = park.animals.find((a) => a.species === "哈斯特鷹");
  await tap("營運");
  await tap("動物清單");
  await tap(a.species + " " + a.id);
  await tap("照護檢查");
  assert.match(await p.locator("#care").innerText(), /哈斯特鷹/);
  await shot("portrait");
  assert.deepEqual(await state(), park);
  // Only prepare the injury and insufficient-funds fixture. Both treatment
  // attempts must use the normal control and the selected animal.
  await p.evaluate((id) => {
    const w = lab.world();
    w.animals.find((a) => a.id === id).health = 76;
    w.cash = 74;
  }, a.id);
  const poor = await state();
  await tap("治療 $75");
  assert.match(
    await p.locator("section [role=status]").textContent(),
    /資金不足/,
  );
  assert.deepEqual(await state(), poor);
  await p.evaluate(() => {
    lab.world().cash = 100;
  });
  await tap("治療 $75");
  const healed = await state();
  assert.equal(healed.cash, 25);
  assert.equal(healed.spent, poor.spent + 75);
  assert.equal(healed.animals.find((f) => f.id === a.id).health, 100);
  assert.deepEqual(
    healed.animals.filter((f) => f.id !== a.id),
    poor.animals.filter((f) => f.id !== a.id),
  );
  assert.equal(await p.getByRole("button", { name: "治療 $75" }).count(), 0);
  await shot("treated");
  await tap("活動紀錄");
  assert.match(await p.locator("#journal").innerText(), /治療 · 健康 76 → 100/);
  assert.equal(
    await p.locator("#journal li").count(),
    Math.min(12, a.journal.length + 1),
  );
  assert.match(await p.locator("#journal li").first().innerText(), /治療/);
  await shot("treatment-log");
  await tap("照護檢查");
  await tap("返回清單");
  await tap("黑鳶 3");
  await tap("活動紀錄");
  assert.doesNotMatch(await p.locator("#journal").innerText(), /治療/);
  assert.equal(await p.locator("#journal li").count(), 12);
  const bounds = await p.locator("section").boundingBox();
  assert.ok(bounds.y > 844 * 0.52);
  const rect = await p.locator("#journal").boundingBox();
  const touch = await p.context().newCDPSession(p);
  for (const delta of [0, 20, 60, 90, 120, null]) {
    await touch.send("Input.dispatchTouchEvent", {
      type:
        delta === 0 ? "touchStart" : delta === null ? "touchEnd" : "touchMove",
      touchPoints:
        delta === null
          ? []
          : [{ x: rect.x + 80, y: rect.y + rect.height - 8 - delta, id: 0 }],
    });
  }
  await p.waitForFunction(
    () => document.querySelector("#journal").scrollTop > 40,
  );
  await p.locator("#journal li").last().scrollIntoViewIfNeeded();
  await shot("kite-log");
  await tap("收起");
  assert.equal(await p.locator("section").isVisible(), false);
  await p.waitForFunction(() =>
    document.querySelector("output").textContent.includes("黑鳶"),
  );
  await shot("collapsed");
  assert.deepEqual(await state(), healed);
  assert.deepEqual(errors, []);
  console.log(
    "PASS",
    before.time,
    before.land[80].stock,
    before.animals[0].hunger,
  );
} finally {
  await browser.close();
}
