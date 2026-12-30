import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/shifts-touch";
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
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length >= 3);
  await tap("暫停");
  await tap("存檔");
  await tap(process.env.POND ? "河鱸池" : "示範園");
  if (process.argv.includes("--study")) {
    const {edit}=await import("../src/world.ts");
    const {toggleClerk}=await import("../src/gift.ts");
    const w=await state();
    assert.equal(edit(w,36,"禮品店"),"");
    assert.equal(toggleClerk(w,36),"");
    await p.evaluate(world=>Object.assign(lab.world(),world),w);
    for (const name of ["營運","員工班表","排班 · 售貨員","晚班"])await tap(name);
    const before=await state();
    await tap("門店試算");
    await tap("返回員工班表");
    assert.deepEqual(await state(),before);
    await tap("排班 · 售貨員");
    await tap("門店試算");
    await p.getByRole("button",{name:/^現況/}).waitFor();
    await shot("compare");
    await tap(/^現況/);
    assert.match(await p.locator("section").innerText(),/換班休店/);
    await tap("比較其他方案");
    await tap(/^增聘替班＋整備/);
    await shot("detail");
    assert.deepEqual(await state(),before);
    await tap("套用方案 $125");
    const after=await state();
    assert.equal(after.cash,before.cash-125);
    assert.equal(after.land[36].stock,20);
    assert.equal(after.shifts.售貨員.reserve.enabled,true);
    assert.equal(after.time,before.time);
    await tap("建造");
    await tap(/^撤銷/);
    assert.deepEqual(await state(),before);
    assert.deepEqual(errors,[]);
    console.log("PASS",before.cash,after.cash);
  } else if (process.argv.includes("--shops")) {
    const {edit}=await import("../src/world.ts");
    const {upgradeInn}=await import("../src/inn.ts");
    const {toggleClerk}=await import("../src/gift.ts");
    const w=await state();
    w.parties=true;
    assert.equal(edit(w,21,"驛站"),"");
    assert.equal(upgradeInn(w,21),"");
    assert.equal(edit(w,36,"禮品店"),"");
    assert.equal(toggleClerk(w,36),"");
    await p.evaluate(world=>Object.assign(lab.world(),world),w);
    for(const role of ["售貨員","房務員"]){
      for(const name of ["營運","員工班表","排班 · "+role,"晚班","增聘替班員 $90","替班耐力課 $80"])await tap(name);
      assert.ok((await state()).shifts[role].reserve.training);
    }
    const mid=await advance(s=>s.time===308);
    assert.ok(mid.shifts.房務員.reserve.active);
    assert.ok(mid.shifts.售貨員.reserve.completed);
    await shot("handover");
    for(const name of ["存檔","存入甲","空地新園","存檔","載入甲"])await tap(name);
    assert.deepEqual(await state(),mid);
    const done=await advance(s=>s.time===641);
    assert.ok(done.shifts.房務員.reserve.completed);
    for(const role of ["房務員","售貨員"]){
      for(const name of ["營運","員工班表","排班 · "+role])await tap(name);
      assert.match(await p.locator("section").innerText(),/替班耐力結訓/);
      await shot(role);
      await tap("暫停替班");
      assert.equal((await state()).shifts[role].reserve.enabled,false);
      await tap("恢復替班");
      assert.equal((await state()).shifts[role].reserve.enabled,true);
    }
    assert.deepEqual(errors,[]);
    console.log("PASS",done.retail.income,done.inns.income);
  } else {
  await tap("營運");
  if (process.env.GUARD) {
    const panel = ["員工班表","排班 · 保全"];
    for (const label of ["安全中心","聘請保全 $90","返回營運",...panel,
      "晚班","增聘替班員 $90","替班耐力課 $80","返回營運","安全中心"]) await tap(label);
    const patrol = await advance(w=>w.time===210);
    assert.ok(patrol.shifts.保全.reserve.active && patrol.watch.officer.t);
    await tap("封園演練");
    await tap("確認演練");
    const mid=await advance(w=>w.watch.incident?.stage==="隔離");
    assert.equal(mid.shifts.保全.reserve.completed,0);
    assert.equal(mid.shifts.保全.worked,0);
    for (const label of ["存檔","存入甲","空地新園","存檔","載入甲"]) await tap(label);
    assert.deepEqual(await state(),mid);
    await tap("演練 · 隔離 ›");
    assert.match(await p.locator("section").innerText(),/替班救援中/);
    await shot("rescue");
    await tap("追蹤保全");
    const done=await advance(w=>!!w.watch.report);
    assert.equal(done.watch.report.responder,"替班");
    assert.equal(done.watch.report.count,patrol.guests.length);
    assert.equal(done.shifts.保全.reserve.completed,1);
    await p.setViewportSize({width:844,height:390});
    await tap("營運");
    await tap("安全中心");
    assert.match(await p.locator("section").innerText(),/已結案 · 替班保全/);
    await shot("report");
    for(const label of ["返回營運","開園",...panel])await tap(label);
    assert.match(await p.locator("section").innerText(),/替班耐力結訓/);
    const reopened=await advance(w=>w.tickets>done.tickets);
    assert.ok(reopened.open);
    assert.deepEqual(errors,[]);
    console.log("PASS",mid.time,done.watch.report,reopened.time);
  } else if (process.env.SERVICE) {
    const fruit = process.env.SERVICE === "fruit";
    const role = fruit ? "果攤員" : "導覽員";
    if (fruit) {
      await p.setViewportSize({ width: 844, height: 390 });
      for (const name of ["餐飲與衛生站","開放分組入園","選址建鮮果攤"]) await tap(name);
      const [x,y] = await p.evaluate(() => {
        const v=lab.v, a=v.position(36);
        const r=a.constructor.Project(a,v.cam.getWorldMatrix().constructor.Identity(),
          v.scene.getTransformMatrix(),v.cam.viewport.toGlobal(innerWidth,innerHeight));
        return [r.x,r.y];
      });
      await p.touchscreen.tap(x,y);
      for (const name of ["確認鮮果攤 $360","鮮果攤 G3","聘果攤員 $40","返回餐飲與衛生站","返回營運"]) await tap(name);
    } else {
      for (const name of ["現場導覽","設置研究站 $260","聘導覽員 $100","加入觀景臺 8,4","開始導覽","返回營運"]) await tap(name);
    }
    const open = ["員工班表","排班 · "+role];
    for (const name of [...open,"晚班","增聘替班員 $90","替班耐力課 $80"]) await tap(name);
    const mid = await advance(w=>fruit ? w.land[36].service===13 : w.time===100);
    assert.ok(mid.shifts[role].reserve.active);
    assert.equal(mid.shifts[role].reserve.completed,0);
    for(const name of ["存檔","存入甲","空地新園","存檔","載入甲"]) await tap(name);
    assert.deepEqual(await state(),mid);
    const taught = await advance(w=>w.shifts[role].reserve.completed===1);
    assert.equal(taught.shifts[role].worked,0);
    assert.ok(fruit ? taught.amenities.vendor.served===1 : taught.docent.income===6);
    for(const name of ["營運",...open]) await tap(name);
    assert.match(await p.locator("section").innerText(),/替班耐力結訓/);
    await shot(role);
    await tap("暫停替班");
    await tap("全天");
    const home=await advance(w=>!w.shifts[role].reserve.active);
    assert.equal(home.shifts[role].worked,1);
    assert.deepEqual(errors,[]);
    console.log("PASS", role,mid.time,taught.time,home.time,home.shifts[role].reserve);
  } else if (process.env.RESERVE) {
    for(const name of ["獸醫巡診","聘請獸醫 $120","改為僅預約","個體名單",/#1$/,"預約巡診","返回值班","返回營運","員工班表","排班 · 獸醫","晚班","增聘替班員 $90"]) await tap(name);
    const start=await state();
    assert.ok(start.shifts.獸醫.reserve.enabled);
    const away=await advance(w=>w.vet.target===1 && w.vet.staff.p!==7);
    assert.equal(away.shifts.獸醫.reserve.active,true);
    await shot("away");
    await tap("暫停替班");
    await tap("全天");
    const mid=await advance(w=>w.time>away.time);
    assert.ok(mid.shifts.獸醫.closing);
    for(const name of ["存檔","存入甲","空地新園","存檔","載入甲"]) await tap(name);
    assert.deepEqual(await state(),mid);
    const done=await advance(w=>w.vet.checks===1&&!w.shifts.獸醫.reserve.active);
    assert.equal(done.shifts.獸醫.reserve.completed,1);
    assert.equal(done.shifts.獸醫.worked,1);
    assert.equal(done.vet.staff.p,7);
    await p.setViewportSize({width:844,height:390});
    for(const name of ["營運","員工班表","排班 · 獸醫","恢復替班"]) await tap(name);
    assert.equal((await state()).cash,done.cash);
    await shot("home");
    await tap("所有職種");
    await tap("排班 · 補給員");
    await tap("全天");
    await tap("增聘替班員 $90");
    await tap("正班休息 6 秒");
    const sub=await advance(w=>w.shifts.補給員.reserve.active);
    assert.equal(sub.shifts.補給員.reserve.worked,1);
    await shot("cover");
    assert.deepEqual(errors,[]);
    console.log("PASS",mid.time,done.time,done.shifts.獸醫,sub.time);
  } else {
  await tap("環境清潔");
  await tap("啟用清潔計畫");
  await tap("聘清潔員 $80");
  await tap("返回營運");
  const staff = async () => {
    await tap("員工班表");
    await tap("排班 · 清潔員");
  };
  await staff();
  if (process.env.FIELD) {
    for (const name of ["晚班","增聘替班員 $90"]) await tap(name);
    const initial = await state();
    await tap("替班耐力課 $80");
    const reserve = w => w.shifts.清潔員.reserve;
    assert.equal((await state()).cash,initial.cash-80);
    const wait = await advance(w=>reserve(w).worked===150);
    assert.equal(reserve(wait).training.taskAt,undefined);
    assert.match(await p.locator("section").innerText(),/待完成一單/);
    await shot("pending");
    for (const name of ["存檔","存入甲","空地新園","存檔","載入甲"]) await tap(name);
    assert.deepEqual(await state(),wait);
    await tap("營運");
    await staff();
    const done = await advance(w=>!!reserve(w).training.taskAt);
    assert.equal(reserve(done).completed,1);
    assert.equal(done.shifts.清潔員.training,undefined);
    assert.match(await p.locator("section").innerText(),/替班耐力結訓/);
    await shot("qualified");
    await p.setViewportSize({width:844,height:390});
    await tap("正班耐力課 $80");
    const later = await advance(w=>reserve(w).worked>=done.shifts.清潔員.reserve.worked+50);
    assert.equal(reserve(later).fatigue,40);
    await shot("both");
    assert.deepEqual(errors,[]);
    console.log("PASS",wait.time,done.time,later.time);
  } else if (process.env.RELIEF) {
    for (const name of ["晚班", "增聘替班員 $90", "啟用正班士氣制", "啟用替班士氣制"]) await tap(name);
    const entry = w => w.shifts.清潔員;
    const relief = w => entry(w).reserve;
    const low = await advance(w => relief(w).morale.recovering);
    assert.ok(relief(low).active && entry(low).closing && low.cleaning.staff.loose);
    assert.equal(entry(low).morale.points, 400);
    await shot("return");
    for (const name of ["存檔","存入甲","空地新園","存檔","載入甲"]) await tap(name);
    assert.deepEqual(await state(), low);
    await tap("營運");
    await staff();
    const rested = await advance(w => !relief(w).active && !relief(w).rest && relief(w).morale.points >=160);
    assert.equal(relief(rested).completed,1);
    assert.ok(relief(rested).morale.recovering);
    await tap("發替班獎金 $20");
    const paid = await state();
    assert.equal(paid.cash, rested.cash-20);
    assert.equal(relief(paid).morale.recovering,false);
    assert.equal(entry(paid).morale.awards,0);
    await tap("發替班獎金 $20");
    assert.deepEqual(await state(),paid);
    await shot("award");
    await p.setViewportSize({width:844,height:390});
    await tap("替班休息 6 秒");
    assert.equal(relief(await state()).rest,60);
    const again = await advance(w=>relief(w).active && !entry(w).closing);
    assert.equal(relief(again).morale.awards,1);
    await shot("back");
    assert.deepEqual(errors,[]);
    console.log("PASS",low.time,rested.time,again.time);
  } else if (process.env.CLEAN_RESERVE) {
    await tap("晚班");
    await tap("增聘替班員 $90");
    const e = w => w.shifts.清潔員;
    const cart = w => w.cleaning.staff;
    const loading = await advance(w => e(w).reserve.active && cart(w).loose && cart(w).t);
    assert.equal(e(loading).worked, 0);
    await tap("暫停替班");
    const returning = await advance(w => e(w).closing && cart(w).loose);
    assert.equal(e(returning).reserve.completed, 0);
    await shot("return");
    await tap("存檔");
    await tap("存入甲");
    await tap("空地新園");
    await tap("存檔");
    await tap("載入甲");
    assert.deepEqual(await state(), returning);
    await p.setViewportSize({ width: 844, height: 390 });
    await tap("營運");
    await staff();
    const primary = await advance(w => e(w).worked > 0);
    assert.equal(e(primary).reserve.completed, 1);
    assert.equal(primary.cleaning.disposed, cart(returning).loose);
    await shot("handover");
    await tap("恢復替班");
    const done = await advance(w => e(w).reserve.completed === 2);
    assert.equal(done.cleaning.trips, 4);
    assert.equal(cart(done).p, 7);
    await tap("營運");
    await tap("環境清潔");
    const ledger = await p.locator("section").innerText();
    assert.match(ledger, /替班交接/);
    assert.match(ledger, /聘薪 \$266/);
    await shot("ledger");
    assert.deepEqual(errors, []);
    console.log("PASS", returning.time, primary.time, done.time, e(done));
  } else if (process.env.MORALE) {
    await tap("全天");
    await tap("班表規則");
    await tap("收合規則");
    await tap("啟用士氣制");
    await tap("發團隊獎金 $20");
    const first = await state();
    assert.equal(first.shifts.清潔員.morale.awards, 1);
    await tap("發團隊獎金 $20");
    assert.deepEqual(await state(), first);
    await shot("award");
    const low = await advance(w => w.shifts.清潔員.morale.recovering && !w.shifts.清潔員.on && !w.shifts.清潔員.rest);
    await shot("low");
    await tap("存檔");
    await tap("存入甲");
    await tap("空地新園");
    await tap("存檔");
    await tap("載入甲");
    assert.deepEqual(await state(), low);
    await p.setViewportSize({ width: 844, height: 390 });
    await tap("營運");
    await staff();
    const active = await advance(w => w.shifts.清潔員.on && !w.shifts.清潔員.morale.recovering);
    assert.ok(active.cleaning.staff.hours > low.cleaning.staff.hours);
    await shot("active");
    await tap("休息 6 秒");
    assert.equal((await state()).shifts.清潔員.rest, 60);
    assert.deepEqual(errors, []);
    console.log("PASS", low.time, low.shifts.清潔員, active.time, active.shifts.清潔員);
  } else {
    await tap("停班");
    const off = await advance((w) => w.time >= 320);
    assert.ok(off.cleaning.created > 0);
    assert.equal(off.cleaning.staff.hours, 0);
    await shot("off");
    await tap("全天");
    const away = await advance((w) => w.time >= 350);
    assert.notEqual(away.cleaning.staff.p, 7);
    await tap("休息 6 秒");
    const mid = await advance((w) => w.time >= 400);
    assert.ok(mid.shifts.清潔員.closing);
    assert.equal(mid.shifts.清潔員.rest, 60);
    await shot("mid");
    await tap("存檔");
    await tap("存入甲");
    await tap("空地新園");
    await tap("存檔");
    await tap("載入甲");
    assert.deepEqual(await state(), mid);
    await tap("營運");
    await staff();
    const rest = await advance((w) => w.time >= 550);
    assert.equal(rest.cleaning.staff.p, 7);
    assert.ok(rest.cleaning.trips > 0 && rest.shifts.清潔員.rest > 0);
    await shot("rest");
    const active = await advance((w) => w.time >= 600);
    assert.ok(active.cleaning.staff.hours > rest.cleaning.staff.hours);
    assert.equal(active.shifts.清潔員.rest, 0);
    await p.setViewportSize({ width: 844, height: 390 });
    await shot("wide");
    assert.deepEqual(errors, []);
    console.log("PASS", active.shifts, active.cleaning.trips);
  }
  }
  }
} finally {
  await b.close();
}
