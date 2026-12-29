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
  await tap("暫停");
  const state = () => p.evaluate(() => lab.world());
  const shot = (name) => p.screenshot({ path: out + "/" + name + ".jpg" });
  await p.evaluate(() => {
    lab.world().animals[0].health = 58;
    lab.world().spent += lab.world().cash - 74;
    lab.world().cash = 74;
  });
  await tap("營運");
  await tap("動物清單");
  await tap("灣鱷 1");
  await tap("照護檢查");
  const before = await state();
  await tap("治療 $75");
  assert.match(
    await p.locator("section [role=status]").textContent(),
    /資金不足/,
  );
  assert.deepEqual(await state(), before);
  await p.setViewportSize({ width: 390, height: 844 });
  await p.evaluate(() => {
    lab.world().spent -= 76;
    lab.world().cash = 150;
  });
  await tap("治療 $75");
  const healed = await state();
  assert.equal(healed.cash, 75);
  assert.equal(healed.animals[0].health, 100);
  assert.deepEqual(healed.animals[1], before.animals[1]);
  assert.match(
    await p.locator("section [role=status]").textContent(),
    /58 → 100/,
  );
  await shot("treated");
  await tap("追蹤觀察");
  await p.waitForFunction(() =>
    document.querySelector("output").textContent.includes("治療後觀察"),
  );
  await shot("watch");
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), healed);
  await tap("營運");
  await tap("動物清單");
  await tap("灣鱷 1");
  await tap("活動紀錄");
  assert.match(await p.locator("#journal").innerText(), /治療 · 健康 58 → 100/);
  await shot("journal");
  await tap("收起");
  await tap("繼續");
  await p.waitForFunction(
    (started) =>
      lab.world().time >= started + 32 &&
      !document.querySelector("output").textContent.includes("治療後觀察"),
    healed.time,
  );
  await tap("暫停");
  assert.equal(
    (await state()).animals[0].journal.filter((e) => e.kind === "治療").length,
    1,
  );
  assert.deepEqual(errors, []);
  console.log("PASS recovery tap / insufficient funds / save / resume");
} finally {
  await browser.close();
}
