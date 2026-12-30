import { tick } from "../src/world.ts";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT || "/tmp/enrichment-stills";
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
  const tap = async (name) => {
    try {
      await by(name).tap({ timeout: 22000 });
    } catch (e) {
      await snap("error");
      throw e;
    }
  };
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
  for (const [species, key] of [
    ["古巴鱷", "croc"],
    ["巴西龜", "slider"],
  ]) {
    console.log(species);
    await tap("存檔");
    await tap(species + "園");
    const base = await state();
    await tap("建造");
    await tap("棲地富化");
    await tap("曬背石灘 $95");
    await point(99);
    assert.equal(await p.getByRole("alert").count(), 1);
    await tap("重新選址");
    await point(111);
    assert.deepEqual(await state(), base);
    await tap("確認曬背石灘");
    const w = await state();
    assert.equal(w.cash, base.cash - 95);
    const a = w.animals[1];
    for (let i = 0; i < 900 && a.action !== "岸邊曬背"; i++) tick(w);
    assert.equal(a.timer, 35);
    assert.equal(a.p, 111);
    for (let timer of [34, 18, 3]) {
      while (a.timer > timer) tick(w);
      const f = await p.evaluate((w) => {
        Object.assign(lab.world(), w);
        lab.v.focus(2);
        return lab.frames.length;
      }, w);
      await p.waitForFunction(
        (n) =>
          lab.frames.length > n + 2 &&
          lab.v.scene.isReady() &&
          lab.v.scene.getMeshByName("富化 111"),
        f,
      );
      const frame = await p.evaluate((key) => {
        const v = lab.v,
          actor = v.scene.transformNodes.find(
            (n) => n.name === "actor" && n.metadata?.id === 2,
          );
        v.cam.alpha = -Math.PI / 2 - actor.rotation.y + 0.22;
        v.cam.beta = 0.99;
        v.cam.radius = key === "slider" ? 1.45 : 4.1;
        return lab.frames.length;
      }, key);
      await p.waitForFunction(
        (n) => lab.frames.length > n + 2 && lab.v.scene.isReady(),
        frame,
      );
      await snap(key + timer);
    }
    while (a.timer) tick(w);
    assert.equal(w.enrichment[111].uses, 1);
    assert.equal(a.play.kind, "曬背石灘");
    console.log(species, "PASS", w.time);
    await tap("全園");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
