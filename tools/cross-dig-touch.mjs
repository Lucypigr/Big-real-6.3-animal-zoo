import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tick } from "../src/world.ts";
const triple = process.argv.includes("--three");
const out = process.env.OUT || "/tmp/cross105";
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
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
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
    assert.ok(f(w), JSON.stringify(w.vet));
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
  const name = "阿氏海蜥";
  for (const label of [
    "空地新園",
    "營運",
    "圖鑑與研究",
    "設置研究站 $260",
    "史前",
    name + "圖鑑",
    "化石探索地圖",
  ])
    await tap(label);
  const before = await state();
  await tap(triple ? "經赤杉谷到風帆嶺 · 共 $150" : "續查赤杉谷 · 共 $115");
  assert.equal((await state()).cash, before.cash - (triple ? 150 : 115));
  const leave = async () => {
    for (const text of ["返回物種頁", "返回圖鑑", "返回營運"]) await tap(text);
  };
  await leave();
  const first = await advance((w) => w.time === 60);
  assert.equal(first.institute.current.dig.next, 0);
  await tap("回覆調查隊");
  await shot("bay");
  await tap(/耗材 1 · 93%/);
  await leave();
  const second = await advance((w) => w.time === 180);
  assert.equal(second.institute.current.dig.first.site, 2);
  assert.equal(second.institute.current.dig.site, 0);
  assert.equal(second.institute.materials, 3);
  for (const label of ["存檔", "存入甲", "空地新園", "存檔", "載入甲"])
    await tap(label);
  assert.deepEqual(await state(), second);
  await tap("營運");
  await tap("回覆調查隊");
  const survey = sectionFor(second.institute.seed, 1, 0);
  await p.locator(".bedSample").nth(survey.answer).tap();
  await shot("valley");
  await tap("試掘" + survey.layers[survey.answer] + " $35");
  if (triple) {
    assert.match(await p.locator("section").innerText(), /第二站評分 87%/);
    await leave();
    const third = await advance((w) => w.time === 320);
    assert.equal(third.institute.current.dig.second.site, 0);
    assert.equal(third.institute.digs, undefined);
    for (const label of [
      "存檔",
      "存入甲",
      "空地新園",
      "存檔",
      "載入甲",
      "營運",
      "回覆調查隊",
    ])
      await tap(label);
    assert.deepEqual(await state(), third);
    await tap(/加 4 秒 · 96%/);
    assert.match(await p.locator("section").innerText(), /成功率 96%/);
    await shot("ridge");
  } else assert.match(await p.locator("section").innerText(), /成功率 97%/);
  await leave();
  const end = await advance((w) => !w.institute.current.due);
  assert.equal(end.time, triple ? 420 : 260);
  assert.equal(end.institute.attempts, 1);
  assert.equal(end.institute.digs.length, 1);
  assert.equal(end.institute.digs[0].first.decision, "裝備");
  await tap("圖鑑與研究");
  await tap("調查手記");
  assert.match(
    await p.locator("section").innerText(),
    triple
      ? /潮痕灣 → 第二站 · 赤杉谷 → 第三站 · 風帆嶺/
      : /潮痕灣 → 第二站 · 赤杉谷/,
  );
  await p.setViewportSize({ width: 844, height: 390 });
  await p.locator("section").evaluate((el) => (el.scrollTop = el.scrollHeight));
  await shot("record");
  assert.deepEqual(errors, []);
  console.log("PASS", end.institute.digs);
} finally {
  await b.close();
}
import { sectionFor } from "../src/strata.ts";
