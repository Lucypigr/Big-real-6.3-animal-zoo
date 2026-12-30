import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/queue-touch";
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
  p.setDefaultTimeout(45000);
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
    for (let i = 0; i < n; i++) tick(w);
    await p.evaluate((snapshot) => {
      Object.assign(lab.world(), snapshot);
      lab.v.rebuild();
    }, w);
  };
  await p.goto((process.env.URL || "http://127.0.0.1:4297") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length >= 3);
  await tap("暫停");
  await tap("存檔");
  await tap("空地新園");
  await tap("建造");
  await tap("二疊紀藍圖");
  await tap("興建第 1 期 · $4105");
  await tap("營運");
  await tap("聘請補給員");
  await tap("開園");
  await tap("獸醫巡診");
  await tap("聘請獸醫 $120");
  for (const name of ["楔齒龍 #1","基龍 #2"]) {
    await tap("個體名單");
    await tap(name);
    await tap("預約巡診");
  }
  await tap("預約候診");
  await tap("提前 #2");
  const queue = await state();
  assert.deepEqual(queue.vet.orders,[2,1]);
  assert.match(await p.locator("section").innerText(),/基龍 #2 · 候選 1/);
  await shot("queue");
  await tap("返回值班");
  await tap("追蹤獸醫");
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(),queue);
  await advance(10);
  assert.equal((await state()).vet.target,2);
  await advance(590);
  await tap("營運");
  await tap("獸醫巡診");
  await tap("病歷");
  await p.setViewportSize({width:844,height:390});
  await shot("record");
  const {vet} = await state();
  assert.deepEqual(vet.history.map(r=>r.id),[2,1]);
  assert.deepEqual(vet.orders,[]);
  assert.equal(vet.stock,2);
  assert.deepEqual(errors,[]);
  console.log("PASS",vet.history);
} finally {
  await b.close();
}
