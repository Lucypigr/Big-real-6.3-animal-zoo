import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tick } from "../src/world.ts";
import { network } from "../src/utilities.ts";
const out = process.env.OUT || "/tmp/utilities-touch";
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
  // Accelerate only the waits. Use fresh ownership to rebuild the utility cache.
  const advance = async (n) => {
    const w = await state();
    for (let i = 0; i < n; i++) tick(w);
    await p.evaluate((snapshot) => {
      Object.assign(lab.world(), snapshot);
      lab.v.rebuild();
    }, w);
  };
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length >= 3);
  await tap("暫停");
  await tap("存檔");
  await tap("空地新園");
  await tap("建造");
  await tap("八區藍圖");
  await tap("興建第 1 期 · $3500");
  await tap("營運");
  await tap("聘請補給員");
  await tap("開園");
  await tap("水電管網");
  await tap("簽約啟用 $120");
  assert.equal(network(await state()).sites.filter((s) => s.issue).length, 2);
  if (process.env.INJURY) {
    await advance(1100);
    const hit = (await state()).animals.filter(a=>a.waterInjury);
    assert.equal(hit.length,2);
    await tap("營運");
    await tap("水電管網");
  }
  await shot("gaps");
  await tap(/淨水泵.*5, 3/);
  await shot("plan");
  await tap("確認埋管 $12");
  await tap(/淨水泵.*11, 3/);
  await tap("確認埋管 $36");
  assert.equal(network(await state()).sites.filter((s) => s.issue).length, 0);
  if(process.env.INJURY) {
    await advance(600);
    assert.deepEqual((await state()).utilities.waterLoss,{});
    for(const label of ["營運","獸醫巡診","聘請獸醫 $120","改為僅預約","水質追蹤"]) await tap(label);
    const text = () => p.locator("section").innerText();
    assert.match(await text(),/缺損 55 · 目前缺損 0/);
    await shot("water");
    await tap("批次預約受損個體");
    await tap("批次預約受損個體");
    const queued = await state();
    assert.deepEqual(queued.vet.orders,[1,2]);
    assert.match(await text(),/新增 0 · 已安排 2/);
    await shot("queued");
    for(const label of ["存檔","存入甲","空地新園","存檔","載入甲"]) await tap(label);
    assert.deepEqual(await state(),queued);
    await advance(850);
    const live=await state();
    assert.equal(live.vet.treatments,2);
    assert.equal(live.vet.stock,0);
    assert.ok(live.animals.every(a=>!a.waterInjury && a.health===100));
    assert.deepEqual(live.vet.history.map(h=>h.finding),["水質受損","水質受損"]);
    await p.setViewportSize({width:844,height:390});
    for(const label of ["營運","獸醫巡診","水質追蹤"]) await tap(label);
    assert.match(await text(),/目前無待治個體/);
    await tap("病歷");
    assert.match(await text(),/水質受損/);
    assert.match(await text(),/受損於 110 秒/);
    await p.locator("section").evaluate(el=>el.scrollTop=150);
    await shot("history");
    assert.deepEqual(errors,[]);
    console.log("PASS", live.vet.history);
  } else {
  await tap("購備援 $40");
  await advance(400);
  const start = await state();
  assert.ok(start.sales > 0);
  await tap("營運");
  await tap("水電管網");
  await tap("停機檢修");
  await tap("確認停機");
  await advance(500);
  const interrupted = await state();
  assert.equal(interrupted.utilities.backup, 0);
  assert.equal(interrupted.utilities.billed, 70);
  assert.ok(interrupted.sales > start.sales);
  assert.equal(interrupted.utilities.waterLoss[40], 10);
  await tap("營運");
  await tap("水電管網");
  await shot("stopped");
  await tap("恢復供應");
  await advance(500);
  const live = await state();
  assert.ok(live.sales > interrupted.sales);
  assert.deepEqual(live.utilities.waterLoss, {});
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), live);
  await p.setViewportSize({ width: 844, height: 390 });
  await tap("營運");
  await tap("水電管網");
  await shot("live");
  assert.deepEqual(errors, []);
  console.log("PASS", interrupted.sales, live.sales, live.utilities.billed);
  }
} finally {
  await b.close();
}
