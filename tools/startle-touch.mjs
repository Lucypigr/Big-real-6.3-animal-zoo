import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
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
  await tap("示範園");
  const before = await state();
  await tap("地景");
  await tap("升高 $10");
  const [x, y] = await p.evaluate(() => {
    const v = lab.v,
      vec = v.position(81),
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
  assert.equal(built.land[81].h, 1);
  assert.equal(built.cash, before.cash - 10);
  assert.deepEqual(built.animals[0].journal, [
    { at: 0, kind: "施工警戒", value: 81 },
  ]);
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), built);
  await p.setViewportSize({ width: 390, height: 844 });
  await tap("營運");
  await tap("動物清單");
  await tap("灣鱷 1");
  await tap("活動紀錄");
  assert.match(
    await p.locator("#journal").innerText(),
    /施工警戒 · 聲源 \(7, 6\)/,
  );
  await shot("entry");
  await tap("收起");
  await p.waitForFunction(
    () =>
      document.querySelector("output").innerText.includes("施工警戒") &&
      lab.v.scene.isReady(),
  );
  await p.setViewportSize({ width: 844, height: 390 });
  // Capture the first rendered response after 300ms. A round trip to
  // Playwright can exceed the reaction duration on a software renderer.
  await p.evaluate(() => {
    const frames = lab.v.scene.onAfterRenderObservable;
    const observer = frames.add(() => {
      if (lab.world().time < 3) return;
      frames.remove(observer);
      document.querySelector("#pause").click();
    });
  });
  await tap("繼續");
  await p.waitForFunction(
    () =>
      lab.world().time >= 3 &&
      document.querySelector("#pause").textContent === "繼續",
  );
  const t = (await state()).time;
  assert.ok(t < 30);
  await shot("alert");
  await tap("繼續");
  await p.waitForFunction(
    () =>
      lab.world().time > 30 &&
      !document.querySelector("output").innerText.includes("施工警戒"),
  );
  await tap("暫停");
  assert.equal(
    (await state()).animals[0].journal.filter((e) => e.kind === "施工警戒")
      .length,
    1,
  );
  assert.deepEqual(errors, []);
  console.log("PASS", t);
} finally {
  await browser.close();
}
