import { begin } from "../src/family.ts";
import { borrow } from "../src/finance.ts";
import { recruit } from "../src/vet.ts";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { demo, tick } from "../src/world.ts";
import { lifespan, toggleLife } from "../src/lifetime.ts";
const memorial = process.env.CASE === "memorial";
const out =
  process.env.OUT || (memorial ? "/tmp/lineage-touch" : "/tmp/move-touch");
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
  // Accelerate only the waits. Use the authoritative simulation for every tick.
  const advance = async (n) => {
    const w = await state();
    for (let i = 0; i < n && w.vet.ward.stable < w.vet.ward.duration; i++)
      tick(w);
    assert.equal(w.vet.ward.stable, w.vet.ward.duration);
    console.log("Ready", w.time);
    await p.evaluate((snapshot) => {
      Object.assign(lab.world(), snapshot);
      lab.v.rebuild();
    }, w);
  };
  const source = demo("赤狐");
  source.open = false;

  assert.equal(begin(source, 1, 2), "");
  for (let i = 0; i < 1200 && source.animals.length < 3; i++) tick(source);
  assert.equal(source.animals.length, 3);
  if (memorial) {
    toggleLife(source);
    source.time = Math.max(...source.animals.slice(0, 2).map(lifespan)) - 1;
    tick(source);
    assert.equal(source.life.records.length, 2);
  }
  assert.equal(borrow(source, 1800), "");
  recruit(source);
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
    "多園區",
    "開設分園",
    "長風草原",
    "園內動物遷園",
    memorial ? "赤狐 #3 · 1 隻" : "赤狐 #1 · 3 隻",
  ])
    await tap(s);
  const before = await state();
  await tap("試算新建接收區");
  if (memorial)
    assert.match(await p.locator("section").innerText(), /隨行紀念 2 筆/);
  await shot("quote");
  await tap("取消");
  assert.deepEqual(await state(), before);
  for (const s of [
    "園內動物遷園",
    memorial ? "赤狐 #3 · 1 隻" : "赤狐 #1 · 3 隻",
    "試算新建接收區",
    "確認遷園並切換",
  ])
    await tap(s);
  const moved = await state();
  assert.equal(moved.peers[0].animals.length, 0);
  assert.equal(moved.animals.length, memorial ? 1 : 3);
  assert.equal(moved.vet.ward.ids.length, memorial ? 1 : 3);
  await shot("arrival");
  await advance(3000);
  await p.setViewportSize({ width: 844, height: 390 });
  for (const s of [
    "營運",
    "獸醫巡診",
    "休養區進度",
    "確認結案",
    "存檔",
    "存入甲",
    "空地新園",
    "存檔",
    "載入甲",
  ])
    await tap(s);
  const loaded = await state();
  assert.ok(!loaded.vet.ward);
  assert.equal(loaded.animals.at(-1).parents.dam, 1);
  if (memorial) {
    await p.setViewportSize({ width: 390, height: 844 });
    for (const s of ["營運", "繁育與家譜", /^赤狐 3 ·/, "父系 2 · 紀念"])
      await tap(s);
    const text = await p.locator("section").innerText();
    assert.match(text, /於本園 #2/);
    assert.match(text, /秒前/);
    await shot("history");
  }
  for (const s of ["營運", "多園區", "聯合譜系"]) await tap(s);
  await shot("family");
  assert.deepEqual(errors, []);
  console.log(
    "PASS",
    loaded.animals.map((a) => a.passport),
  );
} finally {
  await b.close();
}
