import { tick } from "../src/world.ts";
import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const out = process.env.OUT || "/tmp/parcel217";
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
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  p.setDefaultTimeout(80000);
  await p.goto(process.env.URL + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 3);
  const tap = (name) => (
    console.log(name),
    p.getByRole("button", { name, exact: typeof name === "string" }).tap()
  );
  const shot = (name) => p.screenshot({ path: out + "/" + name + ".jpg" });
  const state = () => p.evaluate(() => lab.world());
  await tap("暫停");
  await tap("存檔");
  await tap("錦鯉池");
  async function advance(done) {
    const w = await state();
    for (let n = 0; !done(w) && n < 1200; n++) tick(w);
    assert.ok(done(w), JSON.stringify(w.depot));
    await p.evaluate((snapshot) => {
      Object.assign(lab.world(), snapshot);
      lab.v.rebuild();
    }, w);
  }
  const panel = async () => {
    for (const name of ["營運", "入口倉", "加強餐食材", "食臺配送"])
      await tap(name);
  };
  const reload = async () => {
    for (const name of ["存檔", "存入甲", "空地新園", "存檔", "載入甲"])
      await tap(name);
    await panel();
  };
  for (const name of [
    "營運",
    "入口倉",
    "建入口倉 $120",
    "加強餐食材",
    /訂顆粒四份/,
  ])
    await tap(name);
  await advance((w) => w.time === 30);
  await tap("食臺配送");
  const send = /食臺 6,6.*送出 4 份/;
  await tap(send);
  await advance((w) => w.keeper.p !== 7 && w.keeper.t > 0);
  await reload();
  await shot("route");
  await tap("取消配送");
  await advance((w) => !w.depot.relay);
  await panel();
  await tap(send);
  await advance((w) => !!w.depot.pantry.顆粒.sites && w.keeper.p === 7);
  await panel();
  await shot("arrived");
  await tap(/食臺 6,6.*臺上 4 份/);
  await advance((w) => w.depot.relay?.phase === "退回");
  await reload();
  await advance((w) => !w.depot.relay);
  await panel();
  await tap(send);
  await advance((w) => w.depot.pantry.顆粒.issued > 0);
  const w = await state();
  const a = w.animals.find((a) =>
    a.journal?.some((e) => e.kind === "食臺加強餐" && e.value === 80),
  );
  assert.ok(a);
  assert.equal(w.finance.totals.care, 30);
  await p.setViewportSize({ width: 844, height: 390 });
  for (const name of ["營運", "動物清單", "錦鯉 " + a.id, "活動紀錄"])
    await tap(name);
  assert.match(await p.locator("#journal").innerText(), /食臺加強餐 · 6,6/);
  await shot("meal");
  assert.deepEqual(errors, []);
  console.log("PASS", w.time, w.depot.pantry.顆粒);
} finally {
  await browser.close();
}
