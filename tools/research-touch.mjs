import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/research-touch";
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
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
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
  await tap("圖鑑與研究");
  await tap("設置研究站 $260");
  await tap("園內");
  await tap("楔齒龍圖鑑");
  await tap("開設解說");
  await tap("園區研究樹");
  await tap("加裝分析室 $120");
  await shot("tree");
  await tap("生態 · 棲域解說");
  await tap("培訓自然教育員 $65");
  if (process.env.QUEUE) {
    await tap("候補 · 立案扣 $85");
    await tap("研究總覽");
    await tap("設施 · 預防保養");
    await tap("培訓技術研究員 $65");
    await tap("候補 · 立案扣 $100");
    await tap("優先處理");
    await tap("研究總覽");
    await tap("安全 · 門閂預警");
    await tap("候補 · 立案扣 $115");
    await tap("取消候補");
    await tap("研究總覽");
    await tap("暫停派案");
    await shot("paused");
    await advance(600);
    const pending = await state();
    assert.deepEqual(pending.research.queue, ["設施","生態"]);
    assert.equal(pending.research.current,undefined);
    assert.equal(pending.institute.materials,5);
    for(const label of ["存檔","存入甲","空地新園","存檔","載入甲"]) await tap(label);
    assert.deepEqual(await state(),pending);
    for(const label of ["營運","圖鑑與研究","園區研究樹","恢復派案"]) await tap(label);
    await advance(162);
    const mid = await state();
    assert.equal(mid.research.current.topic,"生態");
    assert.equal(mid.research.completed[0].topic,"設施");
    assert.equal(mid.institute.materials,2);
    await p.waitForFunction(()=>document.querySelector("#fieldStation")?.textContent.includes("1 / 6"));
    await shot("next");
    await advance(120);
    const end=await state();
    assert.deepEqual(end.research.completed.map(c=>c.topic),["設施","生態"]);
    assert.equal(end.research.expenses-pending.research.expenses,185);
    assert.equal(end.institute.materials,1);
    await p.waitForFunction(()=>document.querySelector("#fieldStation")?.textContent.includes("2 / 6"));
    await p.setViewportSize({width:844,height:390});
    await shot("done");
    assert.deepEqual(errors,[]);
    console.log("PASS",end.time,end.research);
  } else {
  const before = await state();
  await tap("啟動研究 $85");
  assert.deepEqual(await state(), before);
  await advance(600);
  await tap("啟動研究 $85");
  assert.equal((await state()).research.current.progress, 0);
  await advance(60);
  await tap("暫停專案");
  await shot("review");
  await advance(50);
  const pending = await state();
  assert.equal(pending.research.current.progress, 60);
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), pending);
  await tap("營運");
  await tap("圖鑑與研究");
  await tap("園區研究樹");
  await tap("繼續專案");
  await advance(400);
  const done = await state();
  assert.equal(done.research.completed[0].at, 770);
  assert.equal(done.institute.materials, 3);
  assert.ok(done.institute.cases.find((n) => n.species === "基龍").lessons > 0);
  await p.waitForFunction(() =>
    document.querySelector("#fieldStation")?.textContent.includes("已完成"),
  );
  await tap("研究總覽");
  await p.setViewportSize({ width: 844, height: 390 });
  await shot("finished");
  await tap("返回研究站");
  await tap("園內");
  assert.match(
    await p.getByRole("button", { name: "基龍圖鑑" }).innerText(),
    /解說中/,
  );
  assert.deepEqual(errors, []);
  console.log("PASS", done.research.completed, done.institute.cases);
  }
} finally {
  await b.close();
}
