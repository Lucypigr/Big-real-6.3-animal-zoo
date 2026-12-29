import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT;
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
  p.setDefaultTimeout(80000);
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 3);
  const tap = (name) => p.getByRole("button", { name, exact: true }).tap();
  await tap("暫停");
  await tap("存檔");
  await tap("黑鳶園");
  const land = async (action, h) => {
    await tap("地景");
    await tap(action + " $10");
    const point = await p.evaluate(() => {
      const v = lab.v,
        q = v.position(83);
      const r = q.constructor.Project(
        q,
        v.cam.getWorldMatrix().constructor.Identity(),
        v.scene.getTransformMatrix(),
        v.cam.viewport.toGlobal(innerWidth, innerHeight),
      );
      return [r.x, r.y];
    });
    await p.touchscreen.tap(...point);
    assert.equal(await p.evaluate(() => lab.world().land[83].h), h);
  };
  const shot = async (label) => {
    await p.waitForFunction(() => lab.v.scene.isReady());
    for (const [name, angle] of [
      ["fence", -1.15],
      ["bank", 1.92],
      ["corner", 0.36],
    ]) {
      await p.evaluate((angle) => {
        const v = lab.v;
        v.cam.target.copyFrom(v.position(83));
        v.cam.alpha = angle;
        v.cam.beta = 1.13;
        v.cam.radius = 5.7;
      }, angle);
      await p.evaluate(
        () =>
          new Promise((resolve) =>
            lab.v.scene.onAfterRenderObservable.addOnce(() => resolve()),
          ),
      );
      await p.screenshot({
        path: out + "/" + label + name + ".jpg",
        quality: 95,
      });
    }
  };
  await land("升高", 1);
  await tap("全園");
  await shot("raised");
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.equal(await p.evaluate(() => lab.world().land[83].h), 1);
  await land("降低", 0);
  assert.ok(
    await p.evaluate(
      () =>
        lab.world().land[98].type === "池塘" &&
        lab.world().land[68].type === "圍欄",
    ),
  );
  assert.deepEqual(errors, []);
  console.log("bank grade OK");
} finally {
  await b.close();
}
