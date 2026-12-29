import { tick } from "../src/world.ts";
import { foxDens } from "../src/blueprint.ts";
import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const out = process.env.OUT || "/tmp/foxpark";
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
  await tap("建造");
  await tap("雙狐繁育園");
  await shot("plan");
  await tap("興建第 1 期 · $" + foxDens[0].cost);
  assert.equal((await state()).animals.length, 4);
  await tap("營運");
  await tap("聘請補給員");
  await tap("開園");
  await tap("繁育與家譜");
  await tap("赤狐 1 · 雌 · 成年");
  await tap("與 雄 2 配對");
  await tap("家譜清單");
  await tap("北極狐 3 · 雌 · 成年");
  await tap("與 雄 4 配對");
  const paired = await state();
  assert.ok(
    paired.staff &&
      paired.open &&
      paired.animals[0].brood &&
      paired.animals[2].brood,
  );
  // Only advance the waiting interval. Leave purchase, pair selection and save in the UI.
  for (let i = 0; i < 3000; i++) tick(paired);
  assert.equal(paired.animals.length, 6);
  assert.ok(paired.animals.every((a) => a.health === 100));
  await p.evaluate((w) => {
    Object.assign(lab.world(), w);
    lab.v.rebuild();
  }, paired);
  await tap("全園");
  await p.waitForFunction(
    () =>
      lab.v.scene.isReady() &&
      lab.v.scene.transformNodes.filter(
        (n) => n.name === "actor" && n.getChildMeshes().some((m) => m.skeleton),
      ).length >= 6,
  );
  await shot("park");
  await tap("存檔");
  await tap("存入甲");
  await p.reload();
  await p.waitForFunction(() => window.lab?.frames.length > 3);
  await tap("暫停");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), paired);
  await tap("營運");
  await tap("繁育與家譜");
  const kit = paired.animals.slice(4).find((a) => a.species === "北極狐");
  assert.ok(kit);
  const row = p.getByRole("button", { name: new RegExp("^北極狐 " + kit.id + " ·") });
  await row.scrollIntoViewIfNeeded();
  await shot("family");
  await row.tap();
  await tap("與母同框");
  await p.waitForFunction(() => lab.v.scene.isReady());
  await shot("kits");
  assert.deepEqual(errors, []);
  console.log("PASS", paired.cash, paired.views, paired.sales);
} finally {
  await b.close();
}
