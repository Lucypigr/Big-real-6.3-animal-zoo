import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT || "/tmp/roads-stills";
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 844, height: 390 },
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
  const tap = (name) => by(name).tap();
  const snap = (name) => p.screenshot({ path: out + "/" + name + ".jpg" });
  const state = () => p.evaluate(() => lab.world());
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
  await tap("暫停");
  await tap("存檔");
  await tap("空地新園");
  const base = await state();
  const open = async () => {
    await tap("建造");
    await tap("路線施工");
  };
  const add = async (tab, tool, p) => {
    await tap(tab);
    await tap(tool);
    await point(p);
  };
  await open();
  await tap("自選起點");
  await point(82);
  await point(127);
  assert.ok(await p.getByRole("alert").count());
  assert.deepEqual(await state(), base);
  await tap("重新起線");
  await tap("從入口起線");
  await point(127);
  await tap("3 格寬");
  await by("整段施工 $520").waitFor();
  await tap("1 格寬");
  await tap("預覽路線");
  assert.deepEqual(await state(), base);
  await tap("整段施工 $160");
  const road = await state();
  assert.equal(base.cash - road.cash, 160);
  for (let i = 22; i <= 127; i += 15) assert.equal(road.land[i].type, "步道");
  await tap("建造");
  await tap("撤銷");
  assert.deepEqual(await state(), base);
  await tap("建造");
  await tap("重做");
  assert.deepEqual(await state(), road);
  await open();
  await tap("連續圍欄");
  await tap("矩形");
  await tap("自選起點");
  await point(98);
  await point(162);
  await tap("加工作門");
  await point(98);
  assert.ok(await p.getByRole("alert").count());
  assert.deepEqual(await state(), road);
  await tap("改放工作門");
  await point(128);
  await snap("quote");
  await tap("預覽路線");
  await snap("pen");
  await tap("整段施工 $720");
  const pen = await state();
  assert.equal(road.cash - pen.cash, 720);
  assert.equal(pen.land[128].type, "工作門");
  assert.equal(pen.land.filter((c) => c.type === "圍欄").length, 15);
  await add("建造", "觀景臺 $150", 142);
  await add("照護", "食臺 $90", 145);
  await add("地景", "池塘 $80", 129);
  await add("照護", "異齒龍 $760", 144);
  await tap("營運");
  await tap("開園");
  await tap("營運");
  await tap("1×");
  await tap("2×");
  await tap("繼續");
  await p.waitForFunction(() => {
    const w = lab.world();
    if (!w.views || !w.guests.some((g) => w.land[g.p].type === "步道"))
      return false;
    document.querySelector("#pause").click();
    return true;
  });
  const active = await state();
  assert.ok(active.views > 0 && active.tickets > 0);
  await snap("open");
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), active);
  assert.deepEqual(errors, []);
  console.log(
    "PASS 觸控斷路拒絕、路寬重報價、預覽、施工、整批撤銷重做、圍場改門、實際遊客通行及存讀",
    active.views,
    active.tickets,
  );
} finally {
  await browser.close();
}
