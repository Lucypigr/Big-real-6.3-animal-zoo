import { seniorAt } from "../src/growth.ts";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/elder234";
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
  const text = () => p.locator("section").innerText();
  const vet = async () => {
    await tap("營運");
    await tap("獸醫巡診");
  };
  if (process.argv.includes("--plan")) {
    const at=seniorAt((await state()).animals[0]);
    await p.evaluate(t=>{lab.world().time=t-2},at);
    await vet();
    for(const name of ["聘請獸醫 $120","改為僅預約","定期巡檢","登記工作區 · 每 3 日","調整 #1","預約轉入高齡照護","取消轉入高齡照護","預約轉入高齡照護"])await tap(name);
    assert.match(await text(),/已預約高齡照護/);
    await shot("plan");
    for(const name of ["存檔","存入甲","空地新園","存檔","載入甲"])await tap(name);
    assert.equal((await state()).vet.rounds[1].autoComfort,true);
    const due=await advance(w=>w.time===at);
    assert.equal(due.vet.rounds[1].comfortSince,at);
    assert.equal(due.vet.rounds[2].days,3);
    const done=await advance(w=>w.vet.rounds[1].checks===1);
    assert.equal(done.vet.rounds[1].due,done.time+600);
    await vet();
    await tap("定期巡檢");
    await tap("調整 #1");
    assert.match(await text(),/額外耗能 5%/);
    await shot("active");
    console.log("PASS",at,done.time);
  } else if (process.env.CIRCUIT) {
    await vet();
    await tap("聘請獸醫 $120");
    await tap("改為僅預約");
    await tap("定期巡檢");
    await tap("開啟連續巡檢");
    await tap("登記工作區 · 每 3 日");
    await shot("plan");
    await tap("追蹤獸醫");
    const mid = await advance((w) => w.vet.checks === 1);
    assert.equal(mid.vet.status, "連續巡檢");
    assert.equal(mid.vet.target, 2);
    await shot("field");
    for (const name of ["存檔", "存入甲", "空地新園", "存檔", "載入甲"])
      await tap(name);
    assert.deepEqual(await state(), mid);
    const final = await advance((w) => w.vet.checks === 2);
    assert.deepEqual(
      final.vet.history.map((r) => r.id),
      [1, 2],
    );
    await vet();
    await tap("定期巡檢");
    await shot("done");
    await tap("關閉連續巡檢");
    assert.equal((await state()).vet.circuit, undefined);
    console.log("PASS", mid.time, final.time);
  } else {
    const now = seniorAt((await state()).animals[0]);
    await p.evaluate((t) => {
      lab.world().time = t;
      lab.world().animals[1].adultSince = t;
    }, now);
    await vet();
    await tap("聘請獸醫 $120");
    await tap("改為僅預約");
    await tap("定期巡檢");

    await tap("工作區高齡照護");
    const before = await state();
    assert.equal(before.vet.rounds[1].comfortSince, now);
    assert.equal(before.vet.rounds[2], undefined);
    if (process.env.RELIEF) {
      await tap("返回值班");
      await tap("工作區 · 全園");
      await tap("工作區 · 西區");
      await tap("定期巡檢");
      assert.match(await text(), /超出工作區/);
      await tap("開啟跨區支援");
      assert.match(await text(), /10 秒後跨區/);
      await shot("relief");
    }
    await shot("book");
    await tap("追蹤獸醫");
    const mid = await advance((w) => w.vet.progress === 15);
    for (const action of ["存檔", "存入甲", "空地新園", "存檔", "載入甲"])
      await tap(action);
    assert.deepEqual(await state(), mid);
    const after = await advance((w) => w.vet.rounds[1].checks === 1);
    if (process.env.RELIEF) {
      assert.equal(after.vet.zone, "東區");
      assert.equal(after.vet.relief, true);
      assert.ok(mid.vet.started >= now + 100);
    }
    assert.equal(after.vet.rounds[1].due, after.time + 600);
    await vet();
    await tap("定期巡檢");
    if (process.env.RELIEF) await tap("關閉跨區支援");
    await tap("調整 #1");
    assert.match(await text(), /額外耗能 5%/);
    await shot("active");
    await tap("改回一般日巡");
    assert.equal((await state()).vet.rounds[1].comfortSince, undefined);
    await tap("安排高齡照護");
    assert.match(await text(), /高齡照護待診/);
    await tap("停止定期巡檢");
    assert.equal((await state()).vet.rounds, undefined);
    console.log("PASS", after.time);
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
