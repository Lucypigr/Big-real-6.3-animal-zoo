import { recruit } from "../src/vet.ts";
import { begin } from "../src/family.ts";
import { lifespan, toggleLife, windowTicks } from "../src/lifetime.ts";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { demo, tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/life-touch";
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
  p.setDefaultTimeout(25000);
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
  const source = demo(process.env.PATIENT || "赤狐");
  source.open = false;
  const triage = process.env.CASE === "triage";
  if (triage) {
    assert.equal(recruit(source), "");
    source.vet.auto = false;
    toggleLife(source);
    source.animals[1].health = 0;
    tick(source);
    source.animals[0].health = 0;
    tick(source);
  } else {
    assert.equal(begin(source, 1, 2), "");
    for (let i = 0; i < 1200 && source.animals.length < 3; i++) tick(source);
    assert.equal(source.animals.length, 3);
    source.time =
      Math.min(...source.animals.slice(0, 2).map(lifespan)) - windowTicks;
  }
  const emergency = process.env.CASE === "critical";
  if (emergency) {
    toggleLife(source);
    source.animals[0].health = 0;
    tick(source);
  }
  await p.addInitScript(
    (world) =>
      localStorage.setItem(
        "biosphere.1.乙",
        JSON.stringify({ world, date: "2026-12-30" }),
      ),
    source,
  );
  await p.goto(process.env.URL + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length >= 3);
  for (const s of [
    "暫停",
    "存檔",
    "載入乙",
    "營運",
    "繁育與家譜",
    "生命紀念簿",
  ])
    await tap(s);
  if (triage) {
    await tap("急診試算");
    await tap("返回生命紀念簿");
    assert.deepEqual(await state(), source);
    await tap("急診試算");
    await p.getByRole("button", { name: "確認急診排序" }).waitFor();
    const text = await p.locator("section").innerText();
    console.log(text);
    assert.deepEqual(await state(), source);
    await shot("triage");
    await tap("確認急診排序");
    const ordered = await state();
    assert.deepEqual(ordered.vet.orders, [2, 1]);
    assert.equal(ordered.vet.stock, 2);
    for (const label of ["存檔", "存入甲", "空地新園", "存檔", "載入甲"])
      await tap(label);
    const replay = await state();
    assert.deepEqual(replay, ordered);
    for (let i = 0; i < 1200 && replay.vet.treatments < 2; i++) tick(replay);
    assert.equal(replay.vet.treatments, 2);
    assert.equal(replay.vet.stock, 0);
    assert.deepEqual(replay.life.records, []);
    for (const r of replay.vet.history)
      assert.ok(
        text.includes(((r.at - ordered.time) / 10).toFixed(1) + " 秒治療"),
      );
    await p.evaluate(
      (snapshot) => Object.assign(lab.world(), snapshot),
      replay,
    );
    for (const label of ["營運", "獸醫巡診", "病歷"]) await tap(label);
    await shot("triage-result");
    assert.deepEqual(errors, []);
    console.log("PASS", replay.vet.history);
  } else if (emergency) {
    await shot("critical");
    await tap("緊急照護 · 赤狐 #1");
    await tap("治療 $75");
    await shot("treated");
    const healed = await state();
    assert.equal(healed.cash, source.cash - 75);
    assert.equal(healed.animals[0].health, 100);
    assert.equal(healed.life.critical[1], undefined);
    assert.deepEqual(errors, []);
    console.log("PASS", healed.cash);
  } else {
    for (const s of ["開啟自然壽命", "確認開啟 · 離世後不會復生"]) await tap(s);
    const current = await state();
    assert.equal(current.life.started, source.time);
    await shot("care");
    for (let i = 0; i < windowTicks - 5; i++) tick(current);
    assert.equal(current.animals.length, 3);
    await p.evaluate(
      (snapshot) => Object.assign(lab.world(), snapshot),
      current,
    );
    await tap("繼續");
    await p.waitForFunction(() => lab.world().life.records.length === 1);
    await tap("暫停");
    await tap("赤狐 #2 · 高齡紀念");
    await shot("parent");
    for (const s of [
      "存檔",
      "存入甲",
      "空地新園",
      "存檔",
      "載入甲",
      "營運",
      "繁育與家譜",
      /^赤狐 3 ·/,
      "父系 2 · 紀念",
    ])
      await tap(s);
    const saved = await state();
    assert.equal(saved.animals.length, 2);
    assert.equal(saved.life.records[0].animal.id, 2);
    assert.match(await p.locator("section").innerText(), /子代 #3/);
    await p.setViewportSize({ width: 844, height: 390 });
    await shot("reload");
    assert.deepEqual(errors, []);
    console.log("PASS", saved.life.records[0].at);
  }
} finally {
  await b.close();
}
