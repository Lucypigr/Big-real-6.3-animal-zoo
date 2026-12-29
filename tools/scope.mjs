import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const out = process.env.OUT || "/tmp/deck43";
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
  p.setDefaultTimeout(35000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  const state = () => p.evaluate(() => lab.world());
  const tap = (name) => p.getByRole("button", { name, exact: true }).tap();
  const shot = (name) => p.screenshot({ path: out + "/" + name + ".jpg" });
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 2);
  await tap("暫停");
  await tap("存檔");
  await tap("八景園");
  const before = await state();
  await tap("營運");
  await tap("展區客流");
  await tap("遊客視角");
  await shot("menu");
  const check = async () => {
    await p.waitForFunction(() => {
      const v = lab.v;
      return (
        v.scope &&
        v.scene.isReady() &&
        v.cam.position.subtract(v.scope.eye).length() < 0.001
      );
    });
    return p.evaluate(() => {
      const { scope: s, cam: c, scene } = lab.v;
      const hits = scene
        .multiPick(
          innerWidth / 2,
          innerHeight / 2,
          (m) => m.isEnabled() && m.isVisible,
        )
        .sort((a, b) => a.distance - b.distance)
        .slice(0, 5)
        .map((r) => r.pickedMesh.name);
      return { tile: s.tile, id: s.id, auto: s.automatic, fov: c.fov, hits };
    });
  };
  const fish = new Map([
    [0, "Koi"],
    [3, "rainbow"],
    [4, "char"],
  ]);
  const waterOnly = process.env.SHORE === "1";
  const sunlight = process.env.SUNLIGHT === "1";
  for (let i = 0; i < 8; i++) {
    if (sunlight && i !== 7) continue;
    if (waterOnly && !fish.has(i)) continue;
    await p.locator("[data-deck]").nth(i).tap();
    const info = await check();
    console.log(i + 1, JSON.stringify(info));
    await shot(String(i + 1));
    if (fish.has(i)) {
      const solid = info.hits.find((name) => name !== "pondSurface");
      assert.equal(
        solid,
        "Clone of " + fish.get(i),
        "岸坡或其他幾何遮住觀景臺中央的魚",
      );
    }
    if (!i && !waterOnly) {
      await tap("放大");
      await p.waitForFunction((f) => lab.v.cam.fov < f, info.fov);
      await tap("下一隻");
      const next = await check();
      assert.notEqual(next.id, info.id);
      await shot("other");
    }
    if (i === 2) assert.equal(info.id, 0);
    if (i === 7) break;
    await tap("換臺");
  }
  if (sunlight) {
    await tap("暮色");
    await check();
    await shot("sunset");
    assert.deepEqual(await state(), before);
    assert.deepEqual(errors, []);
    console.log("PASS sunlight");
  } else if (waterOnly) {
    assert.deepEqual(await state(), before);
    assert.deepEqual(errors, []);
    console.log("PASS shore");
  } else {
    await p.setViewportSize({ width: 390, height: 844 });
    await p.waitForFunction(
      () => lab.v.engine.getRenderHeight() > lab.v.engine.getRenderWidth(),
    );
    await shot("phone");
    const cdp = await p.context().newCDPSession(p);
    for (const [type, x] of [
      ["touchStart", 150],
      ["touchMove", 210],
      ["touchEnd", 0],
    ]) {
      await cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: x ? [{ x, y: 370 }] : [],
      });
    }
    await p.waitForFunction(() => !lab.v.scope.automatic);
    await check();
    await tap("對準");
    assert.ok((await check()).auto);
    await tap("全園");
    assert.ok(await p.evaluate(() => !lab.v.scope));
    assert.deepEqual(await state(), before);
    await tap("營運");
    await tap("展區客流");
    await tap("遊客視角");
    await p.locator("[data-deck]").nth(2).tap();
    assert.equal((await check()).id, 0);
    await p.locator("#speed").tap();
    await p.locator("#speed").tap();
    await tap("繼續");
    await p.waitForFunction(() => lab.v.scope.id > 0, null, { timeout: 90000 });
    await tap("暫停");
    const live = await check();
    const now = await state();
    console.log("live", now.time - before.time, live);
    assert.equal(now.animals.find((a) => a.id === live.id)?.species, "異齒龍");
    assert.ok(live.auto);
    await shot("arrival");
    await tap("建造");
    assert.ok(await p.evaluate(() => !lab.v.scope));
    assert.deepEqual(errors, []);
    console.log("PASS");
  }
} finally {
  await b.close();
}
