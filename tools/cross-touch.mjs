import { tick, edit } from "../src/world.ts";
import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const out = process.env.OUT || "/tmp/branch221";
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
  p.setDefaultTimeout(90000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  const state = () => p.evaluate(() => lab.world());
  const tap = (name) => (
    console.log(name),
    p.getByRole("button", { name, exact: true }).tap()
  );
  const shot = (name) => p.screenshot({ path: out + "/" + name + ".jpg" });
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 2);
  await tap("暫停");
  await tap("存檔");
  const advance = async (done) => {
    const w = await state();
    for (let i = 0; i < 1200 && !done(w); i++) tick(w);
    assert.ok(done(w));
    await p.evaluate((s) => {
      Object.assign(lab.world(), s);
      lab.v.rebuild();
    }, w);
    return w;
  };
  await tap("錦鯉池");
  const seed = await state();
  assert.equal(edit(seed, 80, "補料"), "");
  await p.evaluate((w) => Object.assign(lab.world(), w), seed);
  const open = async () => {
    await tap("營運");
    await tap("入口倉");
  };
  await open();
  await tap("建入口倉 $120");
  await tap("站間調撥");
  await tap("管理分倉");
  await tap("食臺 10,8 · 建分倉 $60");
  await tap("食臺 6,6 · 建分倉 $60");
  await tap("送入分倉");
  await tap("食臺 6,6 · 20 份");
  await tap("食臺 10,8 分倉 · 0 / 20 份");
  await tap("派員調撥五份");
  await advance((w) => !w.depot.relay && w.keeper.p === 7 && !w.keeper.t);
  const panel = async () => {
    await open();
    await tap("分倉互調");
  };
  const send = async () => {
    await panel();
    await tap("調出 食臺 10,8 · 5 / 20 份");
    await tap("接收 食臺 6,6 · 0 / 20 份");
    await tap("外援調撥 5 份 $12");
  };
  await send();
  await advance(
    (w) => w.depot.courier?.cross?.phase === "送達" && w.depot.courier.t,
  );
  for (const name of ["存檔", "存入甲", "空地新園", "存檔", "載入甲"])
    await tap(name);
  await panel();
  await shot("loaded");
  await tap("召回調撥車");
  const returned = await advance((w) => !w.depot.courier);
  assert.equal(returned.depot.branches[114].issued, 0);
  await send();
  await advance(
    (w) => w.depot.courier?.cross?.phase === "送達" && w.depot.courier.t,
  );
  await tap("跟拍外援車");
  await shot("ride");
  const done = await advance((w) => !w.depot.courier);
  assert.equal(done.depot.branches[80].received, 5);
  assert.equal(done.depot.branches[114].issued, 5);
  assert.equal(done.depot.crossings, 1);
  assert.equal(done.finance.totals.transport, 24);
  await p.setViewportSize({ width: 844, height: 390 });
  await panel();
  await shot("complete");
  console.log("PASS", done.time, done.depot.branches);
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
