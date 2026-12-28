import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true,
  });
  page.setDefaultTimeout(90000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("dialog", (d) => d.accept());
  await page.goto((process.env.URL || "http://localhost:4173") + "/?gl2&lab");
  await page.waitForFunction(() => window.lab?.frames.length > 3);
  const tap = async (name) =>
    page.getByRole("button", { name, exact: true }).tap();
  await tap("暫停");
  for (const [label, p] of [
    ["示範園", 96],
    ["錦鯉池", 80],
  ]) {
    await tap("存檔");
    await tap(label);
    await page.evaluate((p) => {
      const { v } = lab;
      v.cam.target.copyFrom(v.position(p));
      v.cam.beta = 0.63;
      v.cam.radius = 2;
      v.cam.alpha = -1.18;
    }, p);
    await page.waitForTimeout(1400);
    const read = () =>
      page.evaluate((p) => {
        const { v } = lab;
        const tray = v.scene.meshes.find(
          (m) => m.name === "ration" && m.parent.position.equals(v.position(p)),
        );
        return [
          lab.world().land[p].stock,
          tray.isEnabled(),
          tray.subMeshes[0].indexCount,
        ];
      }, p);
    const [stock, enabled, indices] = await read();
    console.log(label, stock, enabled, indices);
    assert.equal(stock, 10);
    assert.ok(enabled && indices > 0);
    await page.screenshot({ path: "/tmp/feed-" + p + ".jpg" });
    for (const qty of [1, 0, 20, 10]) {
      await page.evaluate(
        ([p, n]) => {
          lab.world().land[p].stock = n;
        },
        [p, qty],
      );
      await page.evaluate(
        () =>
          new Promise((resolve) =>
            lab.v.scene.onAfterRenderObservable.addOnce(() => resolve(true)),
          ),
      );
      assert.deepEqual(await read(), [qty, qty > 0, (indices * qty) / 10]);
    }
    await tap("全園");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
