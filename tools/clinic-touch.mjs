import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/clinic-touch";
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
  p.setDefaultTimeout(22000);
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
  await tap("更多");
  await tap("示範園區");
  await tap("示範園");
  await tap("全園");
  await tap("營運");
  await tap("員工與後勤");
  await tap("停止自動補給");
  assert.equal((await state()).staff,false);
  const clinic = async () => {
    await tap("動物");
    await tap("獸醫巡診");
    await tap("園區診療站");
  };
  await tap("動物");
  await tap("獸醫巡診");
  await tap("聘請獸醫 $120");
  if(await p.getByRole("button",{name:"返回值班"}).count()) await tap("返回值班");
  await tap("園區診療站");
  await tap("入口側 7・2");
  await shot("cost");
  await tap("確認施工 $410");
  const opened = await state();
  assert.equal(opened.vet.clinic.site, 21);
  await tap("增建備藥庫 $150");
  await tap("庫址 6・2");
  for (let i=0; i<3; i++) await tap("預留三份");
  assert.equal((await state()).vet.clinic.pharmacy.reserve, 9);
  await shot("reserve");
  await tap("派獸醫領藥 $30");
  const during = await advance((w) => w.vet.clinic.trip?.work === 15);
  assert.equal(during.vet.staff.p, 22);
  assert.equal(during.vet.stock, 2);
  await shot("wait");
  await tap("查看診療站");
  await p.screenshot({ path: out + "/field.jpg" });
  await tap("更多");
  await tap("存檔");
  await tap("存入甲");
  await tap("更多");
  await tap("示範園區");
  await tap("空地新園");
  assert.equal((await state()).time, 0);
  await tap("更多");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), during);
  const done = await advance((w) => w.vet.stock === 5);
  assert.equal(done.vet.clinic.loads, 1);
  assert.equal(done.land[21].stock, 1);
  assert.equal(done.vet.clinic.pharmacy.reserve, 6);
  await tap("營運");
  await tap("員工與後勤");
  await tap("聘請補給員");
  await clinic();
  await tap("取回三份");
  await tap("取回三份");
  await tap("開啟自動補藥");
  await tap("派員補給 $35");
  const restocked = await advance((w) => w.land[21].stock === 17);
  assert.ok(restocked.vet.clinic.auto);
  assert.equal(restocked.vet.stock, 5);
  await shot("restock");
  await p.setViewportSize({ width: 844, height: 390 });
  await tap("查看診療站");
  await p.screenshot({ path: out + "/wide.jpg" });
  assert.deepEqual(errors, []);
  console.log("PASS", during.time, done.time, restocked.time, restocked.cash);
} finally {
  await b.close();
}
