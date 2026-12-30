import { chromium } from "playwright";
import { tick } from "../src/world.ts";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT || "/tmp/flight-rim";
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await b.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("dialog", (d) => d.accept());
  page.setDefaultTimeout(65000);
  await page.goto(process.env.URL + "/?lab&gl2");
  await page.waitForFunction(() => window.lab?.frames.length >= 3);
  const tap = async (name) => {
    console.log(name);
    await page.getByRole("button", { name, exact: true }).tap();
  };
  const rim = page.locator("#fish-rim");
  const world = () => page.evaluate(() => lab.world());
  const apply = async (w) =>
    page.evaluate((w) => Object.assign(lab.world(), w), w);
  const check = async (on) => {
    assert.equal(await rim.getAttribute("aria-pressed"), String(on));
    await page.waitForFunction((on) => {
      const v = lab.v;
      const root = v.scene.transformNodes.find(
        (m) => m.name === "actor" && m.metadata.id === v.following,
      );
      const m = root?.getChildMeshes().find((m) => m.skeleton);
      return (
        m && !!m.renderOutline === on && v.scene.isReady() && v.highlightFish
      );
    }, on);
  };
  const shot = async (name) =>
    page.screenshot({ path: out + "/" + name + ".jpg" });
  await tap("暫停");
  for (const name of ["存檔", "示範園含幼體", "矛頜翼龍園", "追蹤"])
    await tap(name);
  await check(false);
  const w = await world();
  for (let i = 0; i < 67; i++) tick(w);
  await apply(w);
  await page.waitForFunction(
    (n) => lab.frames.length >= n + 3,
    await page.evaluate(() => lab.frames.length),
  );
  await check(false);
  await shot("plain");
  await tap("描邊");
  await check(true);
  await shot("on");
  assert.deepEqual(await world(), w);
  const radius = () => page.evaluate(() => lab.v.cam.radius);
  const prior = await radius();
  await tap("縮小");
  await page.waitForFunction((x) => lab.v.cam.radius > x, prior);
  const manual = await radius();
  for (let i = 0; i < 12; i++) tick(w);
  await apply(w);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForFunction(() => lab.v.engine.getAspectRatio(lab.v.cam) < 1);
  await check(true);
  assert.ok(Math.abs((await radius()) - manual) < 0.001);
  await shot("manual");
  await tap("特寫");
  assert.equal(await rim.isVisible(), false);
  await page.waitForFunction(
    () => !lab.v.scene.meshes.some((m) => m.renderOutline),
  );
  await tap("全身");
  await check(true);
  await tap("描邊");
  await check(false);
  await tap("營運");
  await tap("動物清單");
  await tap("矛頜翼龍 1");
  await tap("雙隻同框");
  const pairRim = async (on) => {
    await check(on);
    await page.waitForFunction((on) => {
      const { v } = lab;
      const ids = [v.following, v.companion];
      return (
        !!ids[1] &&
        ids.every((id) => {
          const actor = v.scene.transformNodes.find(
            (m) => m.name === "actor" && m.metadata?.id === id,
          );
          const mesh = actor?.getChildMeshes().find((m) => m.skeleton);
          return mesh && !!mesh.renderOutline === on;
        }) &&
        !v.scene.meshes.some(
          (m) =>
            m.renderOutline &&
            !ids.some((id) =>
              m.isDescendantOf(
                v.scene.transformNodes.find(
                  (a) => a.name === "actor" && a.metadata?.id === id,
                ),
              ),
            ),
        )
      );
    }, on);
  };
  await pairRim(false);
  await tap("描邊");
  await pairRim(true);
  await shot("portrait-pair");
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForFunction(() => lab.v.engine.getAspectRatio(lab.v.cam) > 1);
  await pairRim(true);
  await shot("landscape-pair");
  await tap("描邊");
  await pairRim(false);
  await tap("描邊");
  await pairRim(true);
  await tap("全園");
  await page.waitForFunction(
    () => !lab.v.scene.meshes.some((m) => m.renderOutline),
  );
  assert.equal(await rim.isVisible(), false);
  assert.deepEqual(await world(), w);
  assert.deepEqual(errors, []);
  console.log("PASS", prior, manual);
} finally {
  await b.close();
}
