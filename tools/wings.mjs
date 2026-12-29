import { chromium } from "playwright";
import { demo, tick } from "../src/world.ts";
import profiles from "../src/raptors.json" with { type: "json" };
import assert from "node:assert/strict";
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
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  page.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 160));
  });
  page.on("dialog", (d) => d.accept());
  page.setDefaultTimeout(65000);
  await page.goto(process.env.URL + "/?lab&gl2");
  await page.waitForFunction(() => window.lab?.frames.length > 4);
  await page.tap("#pause");
  const tap = (name) => page.getByRole("button", { name, exact: true }).tap();
  for (const [name, profile] of Object.entries(profiles)) {
    await tap("存檔");
    await tap(name + "園");
    await tap("追蹤");
    await page.waitForFunction(() =>
      lab.v.scene.transformNodes.some(
        (m) =>
          m.name === "actor" && m.metadata.id === 1 && m.metadata.lod === "",
      ),
    );
    const w = demo(name);
    assert.equal(
      await page.evaluate(() => lab.world().animals[0].species),
      name,
    );
    const tips = [];
    let idleWidth;
    const edge = profile.speed === 0.25 ? 20 : 18,
      first = 32 + edge,
      second = first + edge,
      end = second + edge,
      meal = profile.speed === 0.25 ? 200 : 192;
    let folded = false,
      extended = false;
    for (const t of process.env.TRAY
      ? [meal - 10, meal - 4, meal, meal + 10]
      : process.env.CONTACT
        ? [1, 10, 15, 20, end, meal, meal + 5, meal + 10, meal + 14, meal + 18]
        : [
            15,
            32,
            42,
            first - 1,
            first,
            first + 4,
            first + 8,
            second,
            second + 8,
            end,
            meal + 10,
          ]) {
      while (w.time < t) tick(w);
      const info = await page.evaluate((w) => {
        Object.assign(lab.world(), w);
        const v = lab.v;
        v.cam.alpha = w.time < 32 || w.time > 92 ? -0.17 : -1.14;
        v.cam.beta = w.time >= 40 && w.time <= 92 ? 0.68 : 1.34;

        v.engine.beginFrame();
        v.draw(0, 0);
        v.engine.endFrame();
        const root = v.scene.transformNodes.find(
          (m) => m.name === "actor" && m.metadata.id === 1,
        );
        const m = root.getChildMeshes().find((m) => m.skeleton);
        // Check the actual skinned mesh after a skipped approach, when the
        // fold weight alone can look correct while wings are still spread.
        const xyz = m.getPositionData(true, true);
        let left = Infinity, right = -Infinity;
        for (let i = 0; i < xyz.length; i += 3) {
          left = Math.min(left, xyz[i]);
          right = Math.max(right, xyz[i]);
        }
        return [
          m.skeleton.bones.length,
          m.morphTargetManager?.getTarget(0).influence,
          m.material.bumpTexture?.isReady(),
          m.material.metallicTexture?.isReady(),
          m.skeleton.bones
            .find((j) => j.name === "wing_tip_L")
            .getTransformNode().absolutePosition.y,
          root.position.y,
          v.cam.radius,
          right - left,
        ];
      }, w);
      console.log(profile.asset, t, info);
      assert.equal(info[0], 55);
      assert.ok(info[2] && info[3]);
      if (t === first || t === second) {
        assert.equal(w.animals[0].t, 0);
        assert.ok(info[5] > 0.9, "mid-flight height");
        assert.ok(info[6] > profile.span * 2);
      }
      if (t === 15) idleWidth = info[7];
      if (t === end) {
        assert.ok(info[5] < 0.2);
        assert.ok(info[7] < idleWidth * 1.25, "wings remain open on landing");
      }
      if (t === meal - 10) assert.equal(info[5], 0);
      if (t === meal - 4) assert.ok(info[5] > 0 && info[5] < 0.1);
      if (t === meal || t === meal + 10) assert.equal(info[5], 0.1);
      if (t === meal + 10) assert.equal(w.animals[0].action, "進食");
      if (t >= first && t <= second) tips.push(info[4]);
      folded ||= info[1] > 0.9;
      extended ||= info[1] < 0.1;
      if (process.env.CONTACT && ![15, meal + 10, meal + 14].includes(t))
        continue;
      if (!process.env.NO_SHOTS) await page.screenshot({ path: "/tmp/" + profile.asset + t + ".jpg" });
    }
    if (!process.env.CONTACT && !process.env.TRAY) {
      assert.ok(folded && extended);
      assert.ok(Math.max(...tips) - Math.min(...tips) > 0.1);
    }
    await tap("全園");
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
