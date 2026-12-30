import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/perch-touch";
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
  // Run normal simulation ticks outside the renderer to skip waiting on SwiftShader.
  const advance = async (f) => {
    const w = await state();
    for (let n = 0; n < 2400 && !f(w); n++) tick(w);
    assert.ok(f(w), JSON.stringify(w.shifts));
    await p.evaluate((s) => {
      const start = lab.frames.length;
      Object.assign(lab.world(), s);
      window.waitFrame = start + 3;
    }, w);
    await p.waitForFunction(() => lab.frames.length >= window.waitFrame);
    return w;
  };
  await p.goto((process.env.URL || "http://localhost:4265") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length >= 3);
  await tap("暫停");
  await tap("存檔");
  await tap("雙鱸共棲池");
  assert.equal((await state()).animals.length,6);
  await tap("營運");
  await tap("混養管理");
  await tap("分隔");
  assert.equal((await state()).mixing.mode,"雙鱸共棲");
  await tap("風險管理");
  assert.equal((await state()).mixing.mode,"風險管理");
  await tap("雙鱸共棲");
  assert.match(await p.locator("section").innerText(),/19\/18 格/);
  await shot("report");
  for (const name of ["返回營運","獸醫巡診","聘請獸醫 $120","改為僅預約","個體名單",/#4$/,"預約巡診","返回值班","個體名單",/#1$/,"預約巡診"]) await tap(name);
  const mid=await advance(w=>w.vet.target===4 && w.vet.staff.p!==7);
  for (const name of ["存檔","存入甲","空地新園","存檔","載入甲"]) await tap(name);
  assert.deepEqual(await state(),mid);
  const done=await advance(w=>w.vet.checks===2);
  assert.deepEqual(done.vet.history.map(h=>h.id),[4,1]);
  await p.setViewportSize({width:844,height:390});
  await tap("營運");
  await tap("混養管理");
  await shot("done");
  assert.deepEqual(errors,[]);
  console.log("PASS",mid.time,done.time,done.vet.history);
} finally { await b.close(); }
