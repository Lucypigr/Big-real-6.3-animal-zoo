import { tick } from "../src/world.ts";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT || "/tmp/zone-pair";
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
  p.on("dialog", (d) => d.accept());
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(90000);
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  const ready = () => p.waitForFunction(() => window.lab?.frames.length > 2);
  await ready();
  const by = (name) => p.getByRole("button", { name, exact: true });
  const tap = (name) => {
    console.log(name);
    return by(name).tap();
  };
  const snap = (name) => p.screenshot({ path: out + "/" + name + ".jpg" });
  const state = () => p.evaluate(() => lab.world());
  const cell = async (i) => p.locator('[data-area="' + i + '"]').tap();
  await tap("暫停");
  await tap("存檔");
  for (const b of [
    "示範園",
    "營運",
    "員工管理",
    "招募維護員 $90",
    "增聘維護乙 $90",
    "圍欄巡檢",
    "圍欄 (6,5) 加入巡檢",
    "圍欄 (10,5) 加入巡檢",
    "返回值勤",
    "分區派工",
  ])
    await tap(b);
  const text = () => p.locator("#workzone-info").innerText();
  const set = async (i) => {
    await tap("改為全園");
    await cell(i);
    await cell(i);
    console.log(await text());
    await tap("套用分區");
  };
  await set(65);
  assert.deepEqual((await state()).workzones.維護乙, [[65, 65]]);
  await tap("維護甲");
  await set(69);
  if (process.env.BACKUP) {
    for(const name of ["返回值勤","排班與工作區","維護甲","停班","維護乙","啟用跨區替班","啟用連站檢修","返回值勤"]) await tap(name);
    const w=await state();
    const a=w.personnel, b=a.partner;
    assert.equal(a.shift,"停班");
    assert.ok(b.backup && b.paired);
    const sync=async world=>{
      await p.evaluate(w=>Object.assign(lab.world(),w),world);
      await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true)))));
    };
    for(let i=0;i<1500&&!b.covering;i++) tick(w);
    assert.equal(b.staff.job,69);
    assert.equal(b.covering,true);
    assert.equal(a.staff.job,null);
    assert.equal(a.hours,0);
    await sync(w);
    await tap("維護乙");
    await snap("away");
    for(const name of ["排班與工作區","停止跨區替班","維護甲","全天","返回值勤"]) await tap(name);
    const mid=await state();
    assert.equal(mid.personnel.partner.backup,undefined);
    assert.equal(mid.personnel.partner.covering,true);
    for (const name of ["存檔","存入甲","空地新園","存檔","載入甲"]) await tap(name);
    assert.deepEqual(await state(),mid);
    const crew=mid.personnel;
    for(let i=0;i<500&&!crew.partner.covered;i++){
      tick(mid);
      assert.notEqual(crew.staff.job,69);
    }
    assert.equal(crew.partner.covered,1);
    assert.equal(crew.stock+crew.repairs+crew.partner.repairs,3);
    await sync(mid);
    await p.setViewportSize({width:844,height:390});
    for(const name of ["營運","員工管理","維護乙"]) await tap(name);
    await snap("done");
    assert.match(await p.locator("section p").first().innerText(),/替班完成 1 件/);
    assert.deepEqual(errors,[]);
    console.log("PASS",w.time,mid.time,crew.stock,crew.partner.repairs);
  } else {
    assert.match(await text(), /重疊 0 站 · 無人負責 1 站/);
    await snap("split");
    assert.equal(await p.locator("[data-area='50'].uncovered").count(), 1);
    await tap("加入未分派站");
    assert.match(await text(), /無人負責 0 站/);
    assert.deepEqual((await state()).workzones.維護員, [[69, 69]]);
    await tap("套用分區");
    assert.deepEqual((await state()).workzones.維護員, [
      [69, 69],
      [50, 50],
    ]);
    await tap("撤回末區");
    await tap("套用分區");
    await tap("維護乙");
    await set(0);
    assert.ok(
      (await p.locator("section p").first().innerText()).includes("區內沒有"),
    );
    assert.deepEqual((await state()).workzones.維護乙, [[65, 65]]);
    await tap("返回值勤");
    await tap("跟拍維護員");
    const w = await state();
    for (
      let i = 0;
      i < 1400 &&
      !(w.personnel.staff.job === 69 && w.personnel.partner.staff.job === 65);
      i++
    )
      tick(w);
    assert.equal(w.personnel.staff.job, 69);
    assert.equal(w.personnel.partner.staff.job, 65);
    await p.evaluate((w) => {
      Object.assign(lab.world(), w);
    }, w);
    for (const b of ["存檔", "存入甲", "空地新園", "存檔", "載入甲"])
      await tap(b);
    assert.deepEqual(await state(), w);
    await p.setViewportSize({ width: 844, height: 390 });
    for (const b of ["營運", "員工管理", "維護乙", "排班與工作區", "跟隨甲區域"])
      await tap(b);
    const team = (await state()).personnel;
    assert.equal(team.partnerZone, undefined);
    assert.equal(team.partner.staff.job, 65);
    assert.equal((await state()).workzones.維護乙, undefined);
    await snap("linked");
    assert.deepEqual(errors, []);
    console.log("PASS", w.time);
  }
} finally {
  await browser.close();
}
