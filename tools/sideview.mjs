// Use the player camera unchanged. Only the simulation clock is stepped externally.
import { chromium } from "playwright";
import { tick } from "../src/world.ts";
import assert from "node:assert/strict";
import fs from "node:fs";
const dir = process.env.OUT || "/tmp/sideview";
fs.mkdirSync(dir, { recursive: true });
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
  p.setDefaultTimeout(90000);
  const tap = (name) => p.getByRole("button", { name, exact: true }).tap();
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 3);
  await tap("暫停");
  for (const [label, key, steps] of [
    ["草原試養園", "takhi", [0, 1, 7, 14, 20, 32, 50, 68, 80]],
    ["二疊紀園", "sail", [0, 1, 7, 14, 20]],
    ["黑鳶園", "kite", [0, 1, 5, 14, 20]],
    ["虹鱒池", "rainbow", [0, 1, 12, 24, 36, 48]],
  ]) {
    if (process.env.ONLY && !process.env.ONLY.split(",").includes(key))
      continue;
    for (const name of ["存檔", label, "追蹤", "特寫"]) await tap(name);
    await p.waitForFunction(
      () =>
        lab.v.close &&
        lab.v.scene.isReady() &&
        lab.v.scene.transformNodes.some(
          (n) =>
            n.name === "actor" && n.metadata.id === 1 && n.metadata.lod === "",
        ),
    );
    const w = await p.evaluate(() => lab.world());
    assert.equal(w.time, 0);
    for (const step of steps) {
      while (w.time < step) tick(w);
      const n = await p.evaluate((w) => {
        Object.assign(lab.world(), w);
        return lab.frames.length;
      }, w);
      await p.waitForFunction((n) => lab.frames.length >= n + 2, n);
      const [yaw, alpha] = await p.evaluate(() => [
        lab.v.scene.transformNodes.find(
          (n) => n.name === "actor" && n.metadata.id === 1,
        ).rotation.y,
        lab.v.cam.alpha,
      ]);
      const front = Math.cos(Math.PI - yaw - alpha);
      console.log(
        key,
        step,
        w.animals[0].action,
        yaw.toFixed(2),
        alpha.toFixed(2),
        front.toFixed(2),
      );
      if ([20, 80].includes(step))
        assert.ok(front > 0.08 && front < 0.68, key + " " + front);
      if ([0, 14, 20, 48, 80].includes(step))
        await p.screenshot({ path: dir + "/" + key + step + ".jpg" });
    }
    if (key === "takhi") {
      const cdp = await p.context().newCDPSession(p);
      const alpha = () => p.evaluate(() => lab.v.cam.alpha);
      const before = await alpha();
      for (const [type, x] of [
        ["touchStart", 330],
        ["touchMove", 385],
        ["touchMove", 465],
        ["touchEnd", 0],
      ]) {
        await cdp.send("Input.dispatchTouchEvent", {
          type,
          touchPoints: x ? [{ x, y: 186, id: 0 }] : [],
        });
      }
      const after = await alpha();
      assert.ok(Math.abs(after - before) > 0.22);
      for (let i = 0; i < 10; i++) tick(w);
      assert.equal(w.animals[0].action, "進食");
      const n = await p.evaluate((w) => {
        Object.assign(lab.world(), w);
        return lab.frames.length;
      }, w);
      await p.waitForFunction((n) => lab.frames.length >= n + 2, n);
      assert.ok(Math.abs((await alpha()) - after) < 1e-5);
      await tap("全身");
      assert.equal(await p.evaluate(() => lab.v.close), false);
    }
    await tap("全園");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
