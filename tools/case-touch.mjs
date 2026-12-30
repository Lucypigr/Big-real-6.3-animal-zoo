import { tick } from "../src/world.ts";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT || "/tmp/field2";
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const p = await b.newPage({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
});
const errors = [];
p.on("dialog", (d) => d.accept());
p.on("pageerror", (e) => {
  console.log(e.message);
  errors.push(e.message);
});
p.setDefaultTimeout(60000);
const button = (name) => p.getByRole("button", { name, exact: true });
const tap = async (name) => {
  await button(name).tap();
  console.log(name);
};
const snap = (name) => p.screenshot({ path: out + "/" + name + ".jpg" });
const state = () => p.evaluate(() => lab.world());

try {
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 2);
  await tap("暫停");
  await tap("存檔");
  await tap("赤狐園");
  await tap("營運");
  await tap("圖鑑與研究");
  await tap("設置研究站 $260");
  await tap("園內");
  await tap("赤狐圖鑑");
  await tap("開設解說");
  await snap("guide");
  await tap("救援 $65");
  const advance = async (n) => {
    const w = await state();
    while (n-- > 0) tick(w);
    await p.evaluate((w) => {
      // The active panel holds the station by reference, as it does during
      // normal ticks. Preserve it when fast-forwarding a serialized snapshot.
      const station = lab.world().institute;
      for (const key of Object.keys(station)) delete station[key];
      Object.assign(station, w.institute);
      Object.assign(lab.world(), w, { institute: station });
    }, w);
    await p.waitForTimeout(500);
  };
  for (const name of [
    "返回圖鑑",
    "史前",
    "基龍圖鑑",
    "候補發掘 · 基本 $80",
    "返回圖鑑",
    "現代",
    "錦鯉圖鑑",
    "候補救援 · 基本 $65",
    "返回圖鑑",
  ])
    await tap(name);
  await snap("cases");
  await tap("取消候補 · 錦鯉");
  const pending = await state();
  assert.deepEqual(pending.institute.waiting, ["基龍"]);
  for (const name of ["存檔", "存入甲", "空地新園", "存檔", "載入甲"])
    await tap(name);
  assert.deepEqual(await state(), pending);
  await advance(90);
  for (const name of ["營運", "圖鑑與研究", "查看赤狐委託", "檢疫 $40"])
    await tap(name);
  await advance(70);
  if ((await state()).institute.current.phase === "待治療") {
    await tap("康復 $55");
    await advance(100);
  }
  await tap("原棲地放歸");
  const prior = await state();
  await advance(1);
  const next = await state();
  assert.equal(next.institute.current.phase, "發掘");
  assert.equal(next.institute.current.species, "基龍");
  assert.equal(next.cash, prior.cash - 80);
  assert.equal(next.institute.materials, prior.institute.materials - 1);
  assert.equal(next.institute.waiting, undefined);
  await tap("查看基龍委託");
  await snap("dig");
  await advance(120);
  const end = await state();
  assert.ok(["化石入藏", "線索中斷"].includes(end.institute.current.phase));
  assert.deepEqual(errors, []);
  console.log("PASS", end.time, end.institute);
} finally {
  await b.close();
}
