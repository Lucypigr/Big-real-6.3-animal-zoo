import { tick } from "../src/world.ts";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT || "/tmp/paired";
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  p.on("dialog", (d) => d.accept());
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(90000);
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  const ready = () => p.waitForFunction(() => window.lab?.frames.length > 2);
  await ready();
  const by = (name) => p.getByRole("button", { name, exact: true });
  const tap = (name) => {
    console.log(name);
    return by(name).tap();
  };
  const snap = (name) => p.screenshot({ path: out + "/" + name + ".jpg" });
  const state = () => p.evaluate(() => lab.world());
  const cell = async (i) => p.locator('[data-area="' + i + '"]').tap();
  await tap("暫停");
  await tap("存檔");
  for (const b of [
    "示範園",
    "營運",
    "員工管理",
    "招募維護員 $90",
    "排班與工作區",
    "啟用連站檢修",
    "返回值勤",
    "圍欄巡檢",
    "圍欄 (6,5) 加入巡檢",
    "圍欄 (10,5) 加入巡檢",
    "返回值勤",
    "分區派工",
  ])
    await tap(b);

  await tap("維護員");
  await cell(65);
  await cell(69);
  await tap("套用分區");
  await tap("返回值勤");
  const w = await state();
  assert.deepEqual(w.workzones.維護員, [[65, 69]]);
  assert.equal(w.personnel.paired, true);
  for (let i = 0; i < 1400 && !w.personnel.spare; i++) tick(w);
  assert.equal(w.personnel.spare, true);
  await p.evaluate((w) => Object.assign(lab.world(), w), w);
  for (const b of ["存檔", "存入甲", "空地新園", "存檔", "載入甲"])
    await tap(b);
  assert.deepEqual(await state(), w);
  await tap("營運");
  await tap("員工管理");
  await snap("packed");
  await tap("跟拍維護員");
  for (let i = 0; i < 400 && !w.personnel.repairs; i++) tick(w);
  assert.equal(w.personnel.repairs, 1);
  assert.equal(w.personnel.staff.job, 69);
  await p.evaluate((w) => Object.assign(lab.world(), w), w);
  await tap("營運");
  await tap("員工管理");
  await tap("排班與工作區");
  await tap("改為單站檢修");
  await tap("返回值勤");
  assert.equal((await state()).personnel.paired, undefined);
  assert.equal((await state()).personnel.staff.job, 69);
  await snap("next");
  assert.deepEqual(errors, []);
  console.log("PASS", w.time);
} finally {
  await browser.close();
}
