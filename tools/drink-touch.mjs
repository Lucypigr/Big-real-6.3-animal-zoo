import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const feed = !!process.env.FEED;
const out = process.env.OUT;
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
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  p.setDefaultTimeout(80000);
  await p.goto(process.env.URL + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 3);
  const tap = (name) => p.getByRole("button", { name, exact: true }).tap();
  await tap("暫停");
  const state = () => p.evaluate(() => lab.world());
  const shot = (name) => p.screenshot({ path: out + "/" + name + ".jpg" });
  await tap("存檔");
  await tap(feed ? "二疊紀園" : "示範園");
  const before = await state();
  await tap("地景");
  await tap("林木 $55");
  const [x, y] = await p.evaluate(() => {
    const v = lab.v,
      vec = v.position(111),
      V = vec.constructor;
    const r = V.Project(
      vec,
      v.cam.getWorldMatrix().constructor.Identity(),
      v.scene.getTransformMatrix(),
      v.cam.viewport.toGlobal(innerWidth, innerHeight),
    );
    return [r.x, r.y];
  });
  await p.touchscreen.tap(x, y);
  const built = await state();
  assert.equal(built.land[111].type, "林木");
  assert.equal(built.cash, before.cash - 55);
  await tap("地景");
  await tap("追蹤");
  await tap("1×");
  await tap("2×");
  await p.evaluate((feed) => {
    const frames = lab.v.scene.onAfterRenderObservable;
    const observer = frames.add(() => {
      const w = lab.world();
      if (
        feed
          ? w.animals[1].action === "避讓" &&
            w.animals[1].p === 96 &&
            w.animals[0].path[0] === 96
          : w.animals[0].action === "讓出飲水點"
      )
        window.yielded = true;
      if (
        !w.animals[feed ? 0 : 1].journal?.some(
          (e) => e.kind === (feed ? "進食" : "飲水"),
        ) ||
        w.time <= 200
      )
        return;
      frames.remove(observer);
      document.querySelector("#pause").click();
    });
  }, feed);
  await tap("繼續");
  await p.waitForFunction(
    () =>
      lab.world().time > 200 &&
      document.querySelector("#pause").textContent === "繼續",
  );
  const result = await state();
  assert.ok(await p.evaluate(() => window.yielded));
  assert.ok(result.animals.every((a) => a.health === 100));
  await p.setViewportSize({ width: 390, height: 844 });
  await tap("營運");
  await tap("動物清單");
  await tap(feed ? "異齒龍 1" : "灣鱷 2");
  await tap("活動紀錄");
  assert.match(await p.locator("#journal").innerText(), feed ? /進食/ : /飲水/);
  await shot(feed ? "feed" : "drink");
  assert.deepEqual(errors, []);
  console.log(result.time, result.animals[feed ? 0 : 1].journal);
} finally {
  await browser.close();
}
