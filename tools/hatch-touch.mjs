import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/hatch237";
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
  if (process.env.REPORT) {
    await tap("空地新園");
    await tap("營運");
    assert.equal(
      await p.getByRole("button", { name: "回覆調查隊" }).count(),
      0,
    );
    await tap("圖鑑與研究");
    await tap("設置研究站 $260");
    await tap("史前");
    await tap("喙嘴翼龍圖鑑");
    await tap("化石探索地圖");
    await shot("ridge");
    await tap("派隊 $80");
    await tap("返回物種頁");
    await tap("返回圖鑑");
    await tap("返回營運");
    await advance((w) => w.institute.current.due - w.time === 60);
    await tap("回覆調查隊");
    await tap(/加 4 秒 · 85%/);
    assert.equal((await state()).institute.current.dig.wait, 40);
    await tap("返回物種頁");
    await tap("返回圖鑑");
    await tap("返回營運");
    const end = await advance((w) => !w.institute.current.due);
    assert.equal(end.time, 160);
    assert.equal(end.institute.materials, 4);
    await tap("圖鑑與研究");
    await tap("調查手記");
    await shot("record");
    await tap("查閱喙嘴翼龍");
    assert.match(await p.locator("section h3").innerText(), /喙嘴翼龍/);
    assert.deepEqual(errors, []);
    console.log("PASS", end.institute.digs);
  } else {
    await tap("基龍園");
    const field = async () => {
      await tap("營運");
      await tap("圖鑑與研究");
    };
    await field();
    await tap("設置研究站 $260");
    await tap("返回營運");
    await tap("獸醫巡診");
    await tap("聘請獸醫 $120");
    await tap("園區診療站");
    await tap("入口側 7・2");
    await tap("確認施工 $410");
    await tap("加裝培育室 $190");
    await shot("clinic");
    await tap("查看診療站");
    await p.waitForTimeout(800);
    await shot("site");
    await field();
    await tap("史前");
    await tap("基龍圖鑑");
    const finish = async () => {
      await tap("返回圖鑑");
      await tap("返回營運");
      await advance((w) => w.institute.current.due === undefined);
      await tap("圖鑑與研究");
      await tap("查看基龍委託");
    };
    if (process.env.MAP) {
      await tap("化石探索地圖");
      await tap("潮痕灣");
      await shot("coast");
      await tap("赤杉谷");
      await shot("map");
      await tap("派隊 $80");
      await tap("返回物種頁");
      await tap("返回圖鑑");
      await tap("返回營運");
      const paused = await advance(
        (w) => w.institute.current.due - w.time === 60,
      );
      for (const label of ["存檔", "存入甲", "空地新園", "存檔", "載入甲"])
        await tap(label);
      assert.deepEqual(await state(), paused);
      await field();
      await tap("查看現場 · 赤杉谷");
      await shot("event");
      await tap(/耗材 1 · 93%/);
      assert.equal((await state()).institute.materials, 3);
      await tap("返回物種頁");
    } else await tap("發掘 $80");
    await finish();
    await tap("考證 $60");
    await finish();
    if (process.env.SHIFT) {
      for (const name of ["返回圖鑑","返回營運","員工班表","排班 · 復育專員","停班","返回營運","圖鑑與研究","查看基龍委託"]) await tap(name);
    }
    await tap("園內培育 $125");
    if (process.env.SHIFT) {
      const paid = await state();
      await shot("hold");
      for (const name of ["存檔","存入甲","空地新園","存檔","載入甲"]) await tap(name);
      assert.deepEqual(await state(),paid);
      const waiting = await advance(w=>w.time===paid.time+30);
      assert.equal(waiting.institute.current.due,paid.institute.current.due+30);
      for (const name of ["營運","員工班表","排班 · 復育專員","晚班"]) await tap(name);
      assert.equal((await state()).vet.clinic.hatch.shift,"晚班");
      await shot("shift");
      for (const name of ["返回營運","圖鑑與研究","查看基龍委託"]) await tap(name);
    }
    await tap("追蹤復育專員");
    const mid = await advance((w) => w.vet.clinic.hatch.staff?.work === 35);
    assert.equal(mid.land[21].stock, 10);
    await shot("work");
    for (const a of ["存檔", "存入甲", "空地新園", "存檔", "載入甲"])
      await tap(a);
    assert.deepEqual(await state(), mid);
    await advance((w) => w.institute.current.due === undefined);
    assert.equal((await state()).land[21].stock, 9);
    await field();
    await tap("查看基龍委託");
    await tap("檢疫 $40");
    await finish();
    assert.equal((await state()).institute.current.phase, "可安置");
    await shot("ready");
    await p.setViewportSize({ width: 844, height: 390 });
    await tap("轉入園區");
    const before = await state(),
      cell = 95;

    await p.waitForTimeout(900);
    const [x, y] = await p.evaluate((i) => {
      const v = lab.v,
        a = v.position(i);
      const pt = a.constructor.Project(
        a,
        v.cam.getWorldMatrix().constructor.Identity(),
        v.scene.getTransformMatrix(),
        v.cam.viewport.toGlobal(innerWidth, innerHeight),
      );
      return [pt.x, pt.y];
    }, cell);
    await p.touchscreen.tap(x, y);
    const after = await state();
    assert.equal(after.animals.length, 3);
    assert.equal(after.cash, before.cash);
    assert.equal(after.institute.current, undefined);
    assert.equal(after.animals.at(-1).rearedSince, after.time);
    await p.waitForFunction(
      () =>
        lab.v.scene.isReady() &&
        lab.v.scene.transformNodes.some(
          (m) =>
            m.name === "actor" &&
            m.metadata.id === lab.world().animals.at(-1).id &&
            m.metadata.lod === "",
        ),
    );
    await shot("intake");
    assert.deepEqual(errors, []);
    console.log("PASS", after.time, after.animals.at(-1).species);
  }
} finally {
  await b.close();
}
