import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT || "/tmp/supply-study";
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
  const root = process.env.URL || "http://127.0.0.1:3000/";
  await p.goto(root + "?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length >= 3);
  await tap("暫停");
  await tap("存檔");
  const chooser = p.waitForEvent("filechooser");
  await tap("匯入");
  await (await chooser).setFiles("docs/device-outer.json");
  await p.waitForFunction(() => lab.world().time === 15166);
  const before = await state();
  await tap("營運");
  await tap("補給通道檢查");
  await tap("比較補給方案");
  await tap("取消試算");
  assert.deepEqual(await state(), before);
  await tap("比較補給方案");
  await p.getByRole("button", { name: /租車加開門/ }).waitFor();
  console.log(await p.locator("section").innerText());
  await shot("options");
  await tap(/只租巡迴車/);
  await shot("risk");
  await tap("返回比較");
  await tap(/租車加開門/);
  await shot("deal");
  assert.deepEqual(await state(), before);
  await tap("採用方案 $360");
  const built = await state();
  assert.equal(built.cash, before.cash - 360);
  assert.equal(built.time, before.time);
  assert.ok(built.keeper.cart);
  for (const p of [58, 91, 148, 198])
    assert.equal(built.land[p].type, "工作門");
  await tap("建造");
  await tap("撤銷");
  assert.deepEqual(await state(), before);
  await tap("建造");
  await tap("重做");
  assert.deepEqual(await state(), built);
  await p.setViewportSize({ width: 844, height: 390 });
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), built);
  await tap("營運");
  await tap("補給通道檢查");
  await shot("built");
  assert.deepEqual(errors, []);
  console.log("PASS");
} finally {
  await b.close();
}
