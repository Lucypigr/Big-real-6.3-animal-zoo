import { growth } from "../src/growth.ts";
import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const out = process.env.OUT || "/tmp/family38";
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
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
  await tap("二疊紀園");
  const before = await state();
  await tap("營運");
  await tap("繁育與家譜");
  await tap("異齒龍 1 · 雌 · 成年");
  await tap("選育分析");
  const prediction=await p.locator("#genetics").innerText();
  assert.match(prediction,/與 雄 2/);
  assert.match(prediction,/適應/);
  assert.match(prediction, /子代相對體長 [0-9.]+%–[0-9.]+%/);
  assert.deepEqual(await state(),before);
  await p.locator("#genetics").scrollIntoViewIfNeeded();
  await shot("preview");
  await tap("收起分析");
  await tap("與 雄 2 配對");
  await tap("取消配對");
  assert.deepEqual(await state(), before);
  await tap("與 雄 2 配對");
  await shot("pair");
  await tap("1×");
  await tap("2×");
  await tap("繼續");
  await p.waitForFunction(() => lab.world().animals[0].brood?.elapsed >= 3);
  await tap("暫停");
  const incubation = await state();
  assert.ok(incubation.animals[0].brood.laid > 0);
  await shot("nest");
  console.log("incubation", incubation.time, incubation.animals[0].brood);
  async function reload(snapshot) {
    await tap("存檔");
    await tap("存入甲");
    await tap("空地新園");
    await tap("存檔");
    await tap("載入甲");
    assert.deepEqual(await state(), snapshot);
  }
  await reload(incubation);
  await tap("營運");
  await tap("繁育與家譜");
  await tap("異齒龍 1 · 雌 · 孵育中");
  await tap("繼續");
  await p.waitForFunction(() => lab.world().animals.length > 2);
  await tap("暫停");
  const born = await state(),
    child = born.animals[2];
  assert.equal(born.animals.length, 3);
  assert.equal(child.parents.sire, 2);
  assert.equal(child.parents.dam, 1);
  console.log("hatch", child.id, child.parents, child.rearedSince);
  await p.getByRole("button", { name: /^子代 / }).tap();
  assert.match(await p.locator("#family").innerText(), /園內孵化/);
  await shot("tree");
  await tap("選育分析");
  const profile=await p.locator("#genetics").innerText();
  assert.match(profile,/遺傳表現/);
  const length = Math.cbrt(1+(child.parents.traits.mass-50)/250);
  assert.ok(profile.includes("同齡相對體長 "+(100*length).toFixed(1)+"%"));
  assert.match(profile,/排除血親/);
  assert.doesNotMatch(profile,/與 雌 1|與 雄 2/);
  assert.ok(profile.includes("抗病 "+child.parents.traits.resilience));
  await p.locator("#genetics").scrollIntoViewIfNeeded();
  await shot("offspring");
  await tap("父系 2");
  await p.getByRole("button", { name: /^子代 / }).tap();
  await tap("追蹤個體");
  await p.setViewportSize({ width: 844, height: 390 });
  await p.waitForFunction(
    (id) =>
      lab.v.scene.transformNodes.some(
        (m) =>
          m.name === "actor" &&
          m.metadata.id === id &&
          m.metadata.lod === "" &&
          m.scaling.x < 0.8,
      ) && lab.v.scene.isReady(),
    child.id,
  );
  const actual = await p.evaluate(id => lab.v.scene.transformNodes.find(m=>m.name==="actor" && m.metadata.id===id && m.metadata.lod==="").scaling.x, child.id);
  const expected = growth(child,born.time).scale*length;
  console.log({actual, expected, length});
  assert.ok(Math.abs(actual-expected)<0.0002);
  await shot("child");
  await tap("營運");
  await tap("動物清單");
  await tap("繁育與家譜");
  await tap("與母同框");
  await p.waitForFunction(() => lab.v.companion === 1 && lab.v.scene.isReady());
  await shot("together");
  await reload(born);
  await tap("繼續");
  await p.waitForFunction((t) => lab.world().time > t + 40, born.time);
  await tap("暫停");
  assert.equal((await state()).animals.length, 3);
  assert.deepEqual(errors, []);
  console.log("PASS");
} finally {
  await b.close();
}
