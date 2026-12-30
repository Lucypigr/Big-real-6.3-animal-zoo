import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { seniorAt } from "../src/growth.ts";
import { demo, tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/supplement106";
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
  const source = demo("赤狐", false, true);
  source.time = seniorAt(source.animals[0]);
  for (const a of source.animals) {
    a.hunger = 60;
    a.energy = 52;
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
  for (const name of [
    "暫停",
    "存檔",
    "載入乙",
    "營運",
    "繁育與家譜",
    "生命紀念簿",
    "高齡加餐 5 份 $40",
    "暫停加餐 · 剩 5 份",
  ])
    await tap(name);
  const paid = await state();
  assert.equal(paid.cash, source.cash - 40);
  assert.equal(paid.life.started, undefined);
  assert.equal(paid.life.supplement.enabled, false);
  for (const label of ["存檔", "存入甲", "空地新園", "存檔", "載入甲"])
    await tap(label);
  assert.deepEqual(await state(), paid);
  for (const label of [
    "營運",
    "繁育與家譜",
    "生命紀念簿",
    "恢復加餐 · 剩 5 份",
  ])
    await tap(label);
  const fed = await advance((w) => w.life.supplement.left < 5);
  assert.equal(fed.life.supplement.left, 4);
  assert.equal(fed.animals[0].journal.at(-1).kind, "高齡加餐");
  await p.getByRole("button", { name: "暫停加餐 · 剩 4 份" }).waitFor();
  await shot("fed");
  await p.setViewportSize({ width: 844, height: 390 });
  await tap("暫停加餐 · 剩 4 份");
  await shot("paused");
  assert.equal((await state()).life.supplement.enabled, false);
  assert.deepEqual(errors, []);
  console.log("PASS", fed.animals[0].journal);
} finally {
  await b.close();
}
