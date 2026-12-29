import { demo, tick, catalog } from "../src/world.ts";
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
  const page = await browser.newPage({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
  });
  page.setDefaultTimeout(60000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto((process.env.URL ?? "http://127.0.0.1:3000") + "/?lab&gl2");
  await page.waitForFunction(() => window.lab?.frames.length > 3);
  const tap = (name) => page.getByRole("button", { name, exact: true }).tap();
  await tap("暫停");
  for (const [name, t, id] of [
    ["灣鱷", 871, 1],
    ["異齒龍", 791, 2],
  ]) {
    const w = demo(name);
    while (w.time < t) tick(w);
    await page.evaluate((w) => {
      Object.assign(lab.world(), w);
      lab.v.reset();
    }, w);
    await tap("營運");
    await tap("動物清單");
    await tap(name + " " + id);
    await page.waitForFunction(
      (id) =>
        lab.v.scene.isReady() &&
        lab.v.scene.transformNodes.some(
          (n) =>
            n.name === "actor" && n.metadata.id === id && n.metadata.lod === "",
        ),
      id,
    );
    await page.screenshot({
      path: out + "/" + catalog[name].asset + "-single.jpg",
    });
    await tap("雙隻同框");
    await page.waitForFunction(
      (id) => lab.v.companion === 3 - id && lab.v.scene.isReady(),
      id,
    );
    await tap("放大");
    await tap("放大");
    await tap("放大");
    await page.waitForFunction(
      () =>
        lab.v.scene.isReady() &&
        [1, 2].every((id) =>
          lab.v.scene.transformNodes.some(
            (n) =>
              n.name === "actor" &&
              n.metadata.id === id &&
              n.metadata.lod === "",
          ),
        ),
    );
    await page.screenshot({
      path: out + "/" + catalog[name].asset + "-pair.jpg",
    });
    const [a, b] = await page.evaluate(() =>
      [1, 2].map((id) =>
        lab.v.scene.transformNodes
          .find((n) => n.name === "actor" && n.metadata.id === id)
          .position.asArray(),
      ),
    );
    const gap = Math.hypot(a[0] - b[0], a[2] - b[2]);
    assert.ok(gap > 2.8, name + " " + gap);
    assert.deepEqual(await page.evaluate(() => lab.world()), w);
    console.log(name, w.time, gap);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
