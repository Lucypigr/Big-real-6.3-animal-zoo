import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/personnel-touch";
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
  // Accelerate only the waits. Use the authoritative simulation for every tick.
  const advance = async (goal) => {
    const w = await state();
    for (let n = 0; n < 2400 && !goal(w); n++) tick(w);
    assert.ok(goal(w), JSON.stringify(w.personnel));
    await p.evaluate((snapshot) => {
      const w = lab.world();
      // Keep existing panel references while advancing the same park.
      const k = w.personnel.staff;
      Object.assign(k, snapshot.personnel.staff);
      if(w.personnel.partner){
        const partner=w.personnel.partner;
        Object.assign(partner.staff,snapshot.personnel.partner.staff);
        Object.assign(partner,snapshot.personnel.partner,{staff:partner.staff});
        snapshot.personnel.partner=partner;
      }
      Object.assign(w.personnel, snapshot.personnel, { staff: k });
      Object.assign(w, snapshot, { personnel: w.personnel });
    }, w);
    return w;
  };
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length >= 3);
  await tap("暫停");
  await tap("存檔");
  await tap("示範園");
  const staff = async () => {
    await tap("營運");
    await tap("員工管理");
  };
  await staff();
  await tap("招募維護員 $90");
  if (process.env.TANDEM) {
    for(const b of ["排班與工作區","停班","返回值勤","增聘維護乙 $90","排班與工作區","停班","返回值勤","圍欄巡檢","圍欄 (6,5) 加入巡檢","圍欄 (10,5) 加入巡檢"]) await tap(b);
    await advance(w=>w.time>=100);
    await tap(/圍欄 .*6,5.*指定檢修/);
    await tap(/圍欄 .*10,5.*指定檢修/);
    for(const b of ["返回值勤","排班與工作區","全天","維護甲","全天","返回值勤","維護乙","跟拍維護員"]) await tap(b);
    const pair=await advance(w=>w.personnel.staff.p===51 && w.personnel.partner.staff.p===53);
    assert.equal(pair.personnel.staff.job,65);
    assert.equal(pair.personnel.partner.staff.job,69);
    await p.waitForFunction(()=>[-7,-15].every(id=>lab.v.scene.transformNodes.some(n=>n.name==="actor" && n.metadata?.id===id)));
    for(const b of ["存檔","存入甲","空地新園","存檔","載入甲"])await tap(b);
    assert.deepEqual(await state(),pair);
    await staff();
    await shot("pair");
    await tap("維護乙");
    await tap("跟拍維護員");
    await p.setViewportSize({width:844,height:390});
    const both=await advance(w=>w.personnel.staff.work===10);
    assert.equal(both.personnel.partner.staff.work,10);
    const first=await p.evaluate(()=>lab.frames.length);
    await p.waitForFunction(n=>lab.frames.length>n+3,first);
    await p.screenshot({path:out+"/service.jpg"});
    const done=await advance(w=>w.personnel.partner.repairs===1);
    assert.equal(done.personnel.repairs,1);
    assert.equal(done.personnel.stock,1);
    await staff();
    await tap("維護乙");
    await tap("排班與工作區");
    await tap("停班");
    await shot("roster");
    assert.deepEqual(errors,[]);
    console.log("PASS tandem",pair.time,both.time,done.time);
  } else if (process.env.FENCE) {
    await tap("排班與工作區");
    await tap("停班");
    await tap("返回值勤");
    await tap("圍欄巡檢");
    await tap("圍欄 (6,5) 加入巡檢");
    const broken = await advance((w) => w.personnel.wear[65] === 12);
    await tap(/圍欄 .*嚴重受損.*指定檢修/);
    await shot("fence");
    await tap("返回值勤");
    await tap("排班與工作區");
    await tap("全天");
    await tap("返回值勤");
    await tap("跟拍維護員");
    const route = await advance((w) => w.personnel.staff.job === 65 && w.personnel.staff.t > 0);
    await tap("存檔");
    await tap("存入甲");
    await tap("空地新園");
    await tap("存檔");
    await tap("載入甲");
    assert.deepEqual(await state(), route);
    await p.setViewportSize({width:844,height:390});
    await staff();
    await tap("圍欄巡檢");
    const done = await advance((w) => w.personnel.repairs === 1);
    assert.equal(done.personnel.stock,2);
    assert.equal(done.personnel.wear[65],undefined);
    await tap("圍欄 (6,5) 停止巡檢");
    assert.equal((await state()).personnel.fences,undefined);
    await shot("fixed");
    assert.deepEqual(errors,[]);
    console.log("PASS fence",broken.time,route.time,done.time);
  } else {
  await tap("在職培訓 $90");
  await tap("排班與工作區");
  await tap("早班");
  await tap("西區");
  await tap("茶屋優先");
  await advance((w) => w.personnel.trained);
  await shot("shifts");
  await tap("停班");
  await tap("返回值勤");
  const broken = await advance((w) => w.personnel.wear[50] === 12);
  assert.equal(broken.personnel.paid, 16);
  await tap("檢修工單");
  await tap(/茶屋.*指定檢修/);
  await shot("broken");
  await tap("返回值勤");
  await tap("排班與工作區");
  await tap("全天");
  await tap("返回值勤");
  await tap("跟拍維護員");
  const enroute = await advance(
    (w) => w.personnel.staff.t > 0 && w.personnel.staff.p === 37,
  );
  assert.equal(enroute.sales, broken.sales);
  await p.screenshot({ path: out + "/enroute.jpg" });
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), enroute);
  await p.setViewportSize({ width: 844, height: 390 });
  await staff();
  await tap("安排休息");
  await tap("跟拍維護員");
  await advance((w) => w.personnel.staff.work === 5);
  await p.screenshot({ path: out + "/service.jpg" });
  const done = await advance(
    (w) => w.sales > broken.sales && !w.personnel.rest,
  );
  assert.equal(done.personnel.repairs, 1);
  assert.equal(done.personnel.stock, 2);
  await staff();
  await tap("補充 3 組 $36");
  await shot("after");
  assert.equal((await state()).personnel.stock, 5);
  assert.deepEqual(errors, []);
  console.log(
    "PASS",
    broken.time,
    enroute.time,
    done.time,
    broken.sales,
    done.sales,
    done.personnel.repairs,
    done.personnel.paid,
  );
  }
} finally {
  await b.close();
}
