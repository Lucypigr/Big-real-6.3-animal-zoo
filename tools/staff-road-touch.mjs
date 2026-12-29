import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT || "/tmp/staff-road-stills";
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
  await tap("示範園");
  const initial = await state();
  await tap("建造");
  await tap("路線施工");
  await tap("連續員工道");
  await tap("先橫");
  await tap("從入口起線");
  await point(35);
  await tap("預覽路線");
  await snap("preview");
  assert.deepEqual(await state(), initial);
  await tap("整段施工 $120");
  const built = await state();
  assert.equal(built.cash, initial.cash - 120);
  assert.deepEqual(
    [6, 5, 20, 35].map((p) => built.land[p].type),
    Array(4).fill("員工道"),
  );
  await tap("建造");
  await tap("撤銷");
  assert.deepEqual(await state(), initial);
  await tap("建造");
  await tap("重做");
  assert.deepEqual(await state(), built);
  await tap("營運");
  await tap("環境清潔");
  await tap("啟用清潔計畫");
  await tap("聘清潔員 $80");
  await tap("跟隨清潔員");
  await tap("1×");
  await tap("2×");
  await tap("繼續");
  await p.waitForFunction(() => {
    const w = lab.world(),
      k = w.cleaning.staff;
    if (k.p !== 5 && k.p !== 20) return false;
    document.querySelector("#pause").click();
    return true;
  });
  const trip = await state(),
    k = trip.cleaning.staff;
  assert.equal(trip.land[k.p].type, "員工道");
  assert.ok(
    trip.guests.every((g) =>
      [g.p, g.goal, ...g.path].every((i) => trip.land[i].type !== "員工道"),
    ),
  );
  await snap("service");
  await tap("存檔");
  await tap("存入甲");
  await tap("載入甲");
  assert.deepEqual(await state(), trip);
  await tap("繼續");
  await p.waitForFunction(() => lab.world().cleaning.trips > 0);
  await tap("暫停");
  const done = await state();
  assert.ok(done.cleaning.disposed > 0);
  assert.deepEqual(errors, []);
  console.log(
    "PASS",
    trip.time,
    k,
    done.cleaning.trips,
    done.cleaning.disposed,
  );
} finally {
  await browser.close();
}
