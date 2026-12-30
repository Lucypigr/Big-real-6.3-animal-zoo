import { tick } from "../src/world.ts";
import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const out = process.env.OUT || "/tmp/tea47";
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
  const tap = (name) => p.getByRole("button", { name, exact: true }).tap();
  const shot = (name) => p.screenshot({ path: out + "/" + name + ".jpg" });
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 2);
  await tap("暫停");
  await tap("存檔");
  async function report() {
    await tap("營運");
    await tap("茶屋調度");
  }
  if (process.env.STUDY) {
    await tap("示範園");
    await report();
    await tap("入口左側建茶屋 $280");
    const original=await state();
    const study=()=>tap("茶屋 2 試算茶價");
    await study();
    await tap("返回茶屋調度");
    assert.deepEqual(await state(),original);
    await study();
    const plan=p.locator('[data-tea-plan="16"]');
    await plan.waitFor();
    assert.equal(await p.locator("[data-tea-plan]").count(),3);
    assert.deepEqual(await state(),original);
    console.log(await plan.innerText());
    await shot("compare");
    await plan.tap();
    const results=await p.locator("[data-tea-result]").allInnerTexts();
    console.log(results);
    assert.equal(results.length,2);
    assert.match(results[0],/4 杯（\+4）/);
    assert.match(results[1],/8 杯（-5）/);
    await shot("detail");
    await tap("比較其他茶價");
    await tap("試算三園日");
    await plan.tap();
    const daily=await p.locator("[data-tea-daily]").innerText();
    assert.equal(daily.match(/第 [1-3] 日/g)?.length,3);
    console.log(daily);
    assert.deepEqual(await state(),original);
    await shot("three");
    await tap("比較其他茶價");
    await tap("改看一園日");
    await p.setViewportSize({width:844,height:390});
    await plan.tap();
    await tap("套用每杯 $16");
    const changed=await state();
    const expected=structuredClone(original);
    expected.land[50].teaPrice=16;
    assert.deepEqual(changed,expected);
    await shot("applied");
    await tap("存檔");
    await tap("存入甲");
    await tap("空地新園");
    await tap("存檔");
    await tap("載入甲");
    assert.deepEqual(await state(),changed);
    assert.deepEqual(errors,[]);
    console.log("PASS");
  } else if (process.env.PRICE) {
    await tap("示範園");
    await report();
    const shop = p.locator('[data-shop="50"]');
    const fee = (n) => tap("茶屋 1 每杯 $" + n);
    const advance = async (done) => {
      const w = await state();
      while (!done(w) && w.time < 750) tick(w);
      assert.ok(done(w));
      await p.evaluate(w=>Object.assign(lab.world(),w),w);
      return w;
    };
    await fee(8);
    assert.equal((await state()).land[50].teaPrice,8);
    await advance(w=>w.guests.some(g=>g.goal===50 && g.phase===1));
    await fee(16);
    const offer = await state();
    assert.ok(offer.guests.some(g=>g.teaOffer?.cap===8));
    await shot("offer");
    await tap("存檔");
    await tap("存入甲");
    await tap("空地新園");
    await tap("存檔");
    await tap("載入甲");
    assert.deepEqual(await state(),offer);
    await report();
    await advance(w=>w.sales>0);
    assert.equal((await state()).sales,8);
    const sold = await advance(w=>w.teaMix?.high>=2);
    await p.setViewportSize({width:844,height:390});
    await fee(12);
    assert.ok((await shop.innerText()).includes("實收 $"+sold.sales));
    assert.equal((await state()).land[50].teaPrice,undefined);
    await shot("sales");
    assert.deepEqual(errors,[]);
    console.log("PASS",sold.sales,sold.teaMix);
  } else {
  await tap("八景園");
  const before = await state();
  await report();
  await shot("before");
  await tap("入口右側建茶屋 $280");
  const shops = p.locator("[data-shop]");
  assert.equal(await shops.count(), 2);
  assert.equal((await state()).cash, before.cash - 280);
  if (process.env.AUTO) {
    assert.equal(before.land[6].stock, 9);
    assert.equal(before.keeper.job, null);
    await tap("繼續");
    await p.waitForFunction(n => lab.world().keeper.delivered > n, before.keeper.delivered);
    await tap("暫停");
    const supplied = await state();
    assert.equal(supplied.keeper.delivered, before.keeper.delivered + 1);
    assert.equal(supplied.land[6].stock + (supplied.land[6].cups ?? 0), 19);
  } else {
    await p.locator('[data-dispatch="6"]').tap();
    assert.equal((await state()).keeper.requested, 6);
  }
  await tap("1×");
  await tap("2×");
  await tap("繼續");
  await p.waitForFunction(() => lab.world().land[8].cups > 0);
  await tap("暫停");
  const after = await state();
  await p.waitForFunction(() =>
    document
      .querySelector('[data-shop="8"]')
      .textContent.includes("已售 " + lab.world().land[8].cups + " 杯"),
  );
  assert.ok(after.land[6].stock > 10 && after.land[6].cups > 0);
  assert.equal(
    after.sales - before.sales,
    12 * (after.land[6].cups + after.land[8].cups),
  );
  await shot("both");
  await p.locator('[data-restock="8"]').tap();
  const restocked = await state();
  assert.equal(restocked.cash, after.cash - 35);
  assert.equal(restocked.land[8].stock, after.land[8].stock + 10);
  await shops.nth(1).tap();
  await p.waitForFunction(
    () => lab.v.scene.isReady() && lab.v.cam.radius === 9,
  );
  await p.waitForFunction(() =>
    lab.v.scene.meshes.some((m) => m.name === "tree" && !m.isVisible),
  );
  await shot("shop");
  await tap("全園");
  await p.waitForFunction(() =>
    lab.v.scene.meshes
      .filter((m) => m.name === "tree")
      .every((m) => m.isVisible),
  );
  await shot("park");
  await tap("存檔");
  await tap("存入甲");
  await p.reload();
  await p.waitForFunction(() => window.lab?.frames.length > 2);
  await tap("暫停");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), restocked);
  await report();
  await p.setViewportSize({ width: 844, height: 390 });
  await p.waitForFunction(
    () => lab.v.engine.getRenderWidth() > lab.v.engine.getRenderHeight(),
  );
  await shot("reloaded");
  await tap("返回營運");
  assert.deepEqual(errors, []);
  console.log(
    "PASS",
    after.time,
    after.land[6].cups,
    after.land[8].cups,
    restocked.cash,
  );
  }
} finally {
  await b.close();
}
