import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT || "/tmp/multistop-stills";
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
  await tap("八景園");
  const panel = async () => {
    await tap("營運");
    await tap("遊園接駁");
  };
  const before = await state();
  await panel();
  await tap("自訂多站路線");
  for (const station of [22, 82, 127, 187]) {
    await tap(station === 22 ? "選擇起站" : "加入下一站");
    await point(station);
    console.log(station, await p.locator("section p").first().textContent());
  }
  await snap("quote");
  assert.equal((await state()).cash, before.cash);
  await tap("確認多站建線 $528");
  assert.deepEqual((await state()).transport.line.stops, [22, 82, 127, 187]);
  await tap("停站 0.6 秒");
  await tap("發車");
  await tap("跟拍接駁車");
  await tap("繼續");
  await p.waitForFunction(() => {
    const w = lab.world(),
      l = w.transport.line;
    if (!l.onboard.length || l.at < 16 || l.at > 30) return false;
    document.querySelector("#pause").click();
    return true;
  });
  const ride = await state();
  assert.ok(ride.transport.line.onboard.length);
  await snap("ride");
  await tap("存檔");
  await tap("存入甲");
  await tap("載入甲");
  assert.deepEqual(await state(), ride);
  await panel();
  await tap("繼續");
  await p.waitForFunction(() => lab.world().transport.completed >= 3);
  await tap("暫停");
  await snap("served");
  const t = (await state()).transport;
  assert.equal(t.income, t.completed * 4);
  await tap("停駛");
  await tap("增減中途站");
  await point(82);
  assert.deepEqual((await state()).transport.line.stops, [22, 127, 187]);
  await tap("增減中途站");
  await point(82);
  assert.deepEqual((await state()).transport.line.stops, [22, 82, 127, 187]);
  assert.deepEqual(errors, []);
  console.log("PASS", t.completed, t.income, t.departures);
} finally {
  await browser.close();
}
