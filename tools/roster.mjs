import { chromium } from "playwright";
import assert from "node:assert/strict";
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
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  p.setDefaultTimeout(90000);
  await p.goto(process.env.URL + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 3);
  const tap = (name) => p.getByRole("button", { name, exact: true }).tap();
  const state = () => p.evaluate(() => lab.world());
  await tap("暫停");
  await tap("存檔");
  await tap("八景園");
  const start = await state();
  const portraits = process.env.FACE === "1";
  const checked = new Set();
  for (const { id, species } of start.animals) {
    await tap("追蹤");
    if (checked.has(species)) continue;
    checked.add(species);
    await p.waitForFunction((id) => {
      const actor = lab.v.scene.transformNodes.find(
        (m) => m.name === "actor" && m.metadata.id === id,
      );
      return (
        actor?.metadata.lod === "" &&
        actor
          .getChildMeshes()
          .some(
            (m) =>
              m.skeleton &&
              m.material.bumpTexture?.isReady() &&
              m.material.metallicTexture?.isReady(),
          ) &&
        lab.v.scene.isReady() &&
        document
          .querySelector("output")
          .textContent.includes(
            lab.world().animals.find((a) => a.id === id).species,
          )
      );
    }, id);
    console.log(
      id,
      species,
      await p.evaluate(() => lab.v.scene.getActiveIndices()),
    );
    if (portraits) {
      const normal = await p.evaluate(() => lab.v.cam.fov);
      await tap("特寫");
      await p.waitForFunction(() => lab.v.close && lab.v.cam.fov < 0.7);
      await p.screenshot({ path: process.env.OUT + "/" + id + ".jpg" });
      await tap("全身");
      assert.equal(await p.evaluate(() => lab.v.cam.fov), normal);
    } else await p.screenshot({ path: process.env.OUT + "/" + id + ".jpg" });
  }
  assert.equal(checked.size, 8);
  if (portraits) {
    await tap("營運");
    await tap("動物清單");
    await tap("黑鳶 3");
    await tap("頭部特寫");
    await p.setViewportSize({ width: 390, height: 844 });
    await p.waitForFunction(() => lab.v.close && lab.v.cam.fov > 1);
    await p.screenshot({ path: process.env.OUT + "/phone.jpg" });
    await p.setViewportSize({ width: 844, height: 390 });
    await p.waitForFunction(() => lab.v.cam.fov < 0.7);
    await tap("放大");
    const zoom = await p.evaluate(() => lab.v.cam.radius);
    await tap("縮小");
    assert.ok((await p.evaluate(() => lab.v.cam.radius)) > zoom);
  }
  const initial = await p.evaluate(() => lab.v.cam.alpha);
  const cdp = await p.context().newCDPSession(p);
  for (const x of [600, 525, 410, 305, 220, 0]) {
    await cdp.send("Input.dispatchTouchEvent", {
      type: x === 600 ? "touchStart" : x ? "touchMove" : "touchEnd",
      touchPoints: x ? [{ x, y: 175, id: 0 }] : [],
    });
  }
  await p.waitForFunction(
    (angle) => Math.abs(lab.v.cam.alpha - angle) > 0.6,
    initial,
  );
  const final = await p.evaluate(() => lab.v.cam.alpha);
  await p.waitForTimeout(750);
  assert.equal(await p.evaluate(() => lab.v.cam.alpha), final);
  console.log({ initial, final });
  assert.deepEqual(await state(), start);
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
