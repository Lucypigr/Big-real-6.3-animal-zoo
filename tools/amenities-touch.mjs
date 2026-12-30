import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/amenity-stills";
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    viewport: { width: 844, height: 390 },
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
    assert.ok(f(w), JSON.stringify(w.amenities));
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
  const point = async (i) => {
    const [x, y] = await p.evaluate((i) => {
      const { v } = lab,
        a = v.position(i);
      const r = a.constructor.Project(
        a,
        v.cam.getWorldMatrix().constructor.Identity(),
        v.scene.getTransformMatrix(),
        v.cam.viewport.toGlobal(innerWidth, innerHeight),
      );
      return [r.x, r.y];
    }, i);
    await p.touchscreen.tap(x, y);
  };
  const menu = async () => {
    await tap("營運");
    await tap("餐飲與衛生站");
  };
  await menu();
  await tap("開放分組入園");
  if (process.env.CIRCUIT) {
    for(const tile of [36,35]){
      await tap("選址建鮮果攤");
      await point(tile);
      await tap("確認鮮果攤 $360");
    }
    await tap("鮮果攤 F3");
    await tap("聘果攤員 $40");
    await tap("自動巡攤");
    assert.ok((await state()).amenities.vendor.circuit);
    await tap("查看現場");
    const mid=await advance(w=>w.amenities.sites[36].assisted && w.amenities.vendor.site===35 && w.amenities.vendor.staff.t>0);
    for(const label of ["存檔","存入甲","空地新園","存檔","載入甲"])await tap(label);
    assert.deepEqual(await state(),mid);
    const arrived=await advance(w=>w.amenities.vendor.staff.job===35 && w.land[35].service===13);
    await menu();
    await tap("鮮果攤 F3");
    await shot("at-counter");
    await tap("查看現場");
    await shot("service");
    const after=await advance(w=>w.amenities.served===arrived.amenities.served+1);
    assert.equal(after.time,arrived.time+1);
    assert.equal(after.amenities.sites[35].assisted,arrived.amenities.sites[35].assisted+1);
    await p.setViewportSize({width:390,height:844});
    await menu();
    await tap("鮮果攤 G3");
    await shot("circuit");
    await tap("固定此攤");
    const fixed=await state();
    assert.equal(fixed.amenities.vendor.site,36);
    assert.equal(fixed.amenities.vendor.circuit,undefined);
    await tap("召回果攤員");
    assert.equal((await state()).amenities.vendor.site,undefined);
    assert.deepEqual(errors,[]);
    console.log("PASS",mid.time,arrived.time,after.time,after.amenities.vendor.served,after.amenities.income);
  } else if (process.env.FRUIT) {
    await tap("選址建鮮果攤");
    // G3 is underneath the re-opened build button on a landscape phone.
    await p.evaluate(() => {
      window.strayClicks = [];
      document.querySelector("section").addEventListener("click", (e) => {
        window.strayClicks.push(e.target.textContent);
      });
    });
    await point(36);
    await p.waitForFunction(
      () => !document.querySelector("section").hidden,
      undefined,
      { timeout: 8000 },
    );
    await shot("quote");
    assert.deepEqual(await p.evaluate(() => window.strayClicks), []);
    assert.equal((await state()).amenities, undefined);
    const vendor = !!process.env.VENDOR;
    await tap("確認鮮果攤 $360");
    await tap("鮮果攤 G3");
    if(vendor) await tap("聘果攤員 $40");
    await tap("預訂 2 人");
    await tap("啟用清潔計畫");
    await tap("聘清潔員 $80");
    await shot("counter");
    await tap("查看現場");
    const before = await advance((w) => w.land[36].service === (vendor ? 13 : 19));
    if(vendor) assert.equal(before.amenities.vendor.staff.job,36);
    const id = before.land[36].queue[0];
    const buyer = (w) => w.guests.find((g) => g.id === id);
    assert.ok(buyer(before).outing.hunger >= 48);
    await shot("fruit");
    for (const label of ["存檔", "存入甲", "空地新園", "存檔", "載入甲"])
      await tap(label);
    assert.deepEqual(await state(), before);
    const after = await advance((w) => w.amenities.served === 1);
    assert.equal(after.time, before.time + 1);
    assert.equal(buyer(after).budget, buyer(before).budget - 4);
    assert.equal(buyer(after).outing.hunger, 0);
    assert.equal(after.land[36].stock, before.land[36].stock - 1);
    assert.equal(after.finance.register.amenities[36], 4);
    if(vendor) assert.equal(after.amenities.vendor.served,1);
    const later = await advance(
      (w) => w.amenities.served >= 3 && w.cleaning.trips > 0,
    );
    await p.setViewportSize({ width: 390, height: 844 });
    await menu();
    await tap("鮮果攤 G3");
    await shot("sales");
    assert.deepEqual(errors, []);
    console.log(
      "PASS",
      id,
      before.time,
      buyer(before).outing.hunger,
      later.time,
      later.amenities.sites[36],
      later.cleaning.trips,
    );
  } else {
    await tap("選址建公廁");
    await point(21);
    await tap("確認公廁 $320");
    await tap("選址建飲水站");
    await point(36);
    await tap("確認飲水站 $280");
    await tap("飲水站 G3");
    await tap("每次 $4");
    await tap("預訂 2 人");
    await tap("啟用清潔計畫");
    await tap("聘清潔員 $80");
    await shot("panel");
    await tap("查看現場");
    const before = await advance((w) => w.land[36].service > 6);
    await shot("drink");
    await tap("存檔");
    await tap("存入甲");
    await tap("空地新園");
    await tap("存檔");
    await tap("載入甲");
    assert.deepEqual(await state(), before);
    await menu();
    await tap("公廁 G2");
    await tap("查看現場");
    const served = await advance(
      (w) => w.land[21].service > 6 && w.amenities.income > 0,
    );
    await shot("wc");
    const after = await advance(
      (w) => w.amenities.sites[21].served > 0 && w.cleaning.trips > 0,
    );
    assert.equal(after.amenities.income, after.amenities.sites[36].served * 4);
    assert.equal(after.amenities.sites[36].limit, 2);
    assert.ok(after.time > served.time);
    assert.deepEqual(errors, []);
    console.log(
      "PASS 公廁飲水站選址、價格、容量、實景、服務中重載、消費及清運",
    );
  }
} finally {
  await b.close();
}
