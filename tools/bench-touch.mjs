import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/bench233";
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
  await tap("示範園");
  const clinic = async () => {
    await tap("營運");
    await tap("獸醫巡診");
    await tap("園區診療站");
  };
  await tap("營運");
  await tap("獸醫巡診");
  await tap("聘請獸醫 $120");
  await tap("園區診療站");
  await tap("入口側 7・2");
  await shot("cost");
  await tap("確認施工 $410");
  const opened = await state();
  assert.equal(opened.vet.clinic.site, 21);

  await tap("加裝整備台 $130");
  assert.equal((await state()).cash, opened.cash - 130);
  await tap("派獸醫整備 $15");
  assert.match(await p.locator("section").innerText(), /器材無需保養/);
  await tap("返回獸醫");
  await tap("改為僅預約");
  await tap("個體名單");
  await tap(/#1$/);
  await tap("預約巡診");
  await tap("返回值班");
  await tap("追蹤獸醫");
  await advance(
    (w) => w.vet.checks === 1 && w.vet.staff.p === 7 && !w.vet.staff.t,
  );
  await clinic();
  await tap("派獸醫整備 $15");
  const during = await advance((w) => w.vet.clinic.trip?.work === 15);
  assert.equal(during.vet.wear, 1);
  await shot("work");
  await tap("查看診療站");
  await p.waitForTimeout(550);
  await p.screenshot({ path: out + "/site.jpg" });
  for (const name of ["存檔", "存入甲", "空地新園", "存檔", "載入甲"])
    await tap(name);
  assert.deepEqual(await state(), during);
  const end = await advance((w) => w.vet.clinic.bench.uses === 1);
  assert.equal(end.vet.wear, 0);
  assert.equal(end.land[21].stock, 9);
  await clinic();
  await tap("開啟自動整備");
  assert.ok((await state()).vet.clinic.bench.auto);
  await shot("done");
  assert.deepEqual(errors, []);
  console.log("PASS", during.time, end.time);
} finally {
  await b.close();
}
