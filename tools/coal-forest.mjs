import { tick } from "../src/world.ts";
import { coalForest } from "../src/blueprint.ts";
import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const out = process.env.OUT || "/tmp/coalforest";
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
  p.setDefaultTimeout(90000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  const state = () => p.evaluate(() => lab.world());
  const tap = (name) => p.getByRole("button", { name, exact: true }).tap();
  const shot = (name) => p.screenshot({ path: out + "/" + name + ".jpg" });
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 3);
  await tap("暫停");
  await tap("存檔");
  await tap("空地新園");
  const plan = async (index) => {
    await tap("建造");
    await tap("二疊紀藍圖");
    await tap("興建第 " + (index + 1) + " 期 · $" + coalForest[index].cost);
  };
  await plan(0);
  assert.equal((await state()).animals.length, 2);
  await tap("營運");
  await tap("聘請補給員");
  await tap("開園");
  const active = await state();
  assert.ok(active.staff && active.open);
  // Advance only the waiting interval. Construction and payments stay on the player path.
  for (let i = 0; i < 5000; i++) tick(active);
  assert.ok(active.cash > coalForest[1].cost && active.sales && active.views);
  await p.evaluate((w) => Object.assign(lab.world(), w), active);
  await plan(1);
  const result = await state();
  assert.equal(result.animals.length, 4);
  assert.equal(result.cash, active.cash - coalForest[1].cost);
  await tap("全園");
  await p.waitForFunction(
    () =>
      lab.v.scene.isReady() &&
      lab.v.scene.transformNodes.filter(
        (n) => n.name === "actor" && n.getChildMeshes().some((m) => m.skeleton),
      ).length >= 4,
  );
  await shot("park");
  await tap("存檔");
  await tap("存入甲");
  await p.reload();
  await p.waitForFunction(() => window.lab?.frames.length > 3);
  await tap("暫停");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), result);
  await tap("建造");
  await tap("二疊紀藍圖");
  assert.match(await p.locator("section").innerText(), /二疊紀四區已建成/);
  await shot("route");
  assert.deepEqual(errors, []);
  console.log("PASS", result.cash, result.views, result.sales);
} finally {
  await b.close();
}
