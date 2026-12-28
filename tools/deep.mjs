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
  await tap("存檔");
  await tap("空地新園");
  await page.evaluate(() => {
    const { v } = lab;
    v.cam.target.copyFrom(v.position(112));
    v.cam.beta = 0.09;
    v.cam.alpha = -Math.PI / 2;
    v.cam.radius = 10;
  });
  await page.waitForTimeout(1300);
  async function lay(button, cell) {
    await tap("地景");
    await tap(button);
    const [x, y] = await page.evaluate((p) => {
      const { v } = lab,
        pos = v.position(p);
      const at = pos.constructor.Project(
        pos,
        v.cam.getWorldMatrix().constructor.Identity(),
        v.scene.getTransformMatrix(),
        v.cam.viewport.toGlobal(innerWidth, innerHeight),
      );
      return [at.x, at.y];
    }, cell);
    await page.touchscreen.tap(x, y);
  }
  for (const p of [111, 112, 113]) {
    for (let i = 1; i <= 3; i++) {
      await lay("降低 $10", p);
      assert.equal(await page.evaluate((j) => lab.world().land[j].h, p), -i);
    }
    await lay("池塘 $80", p);
    assert.equal(
      await page.evaluate((j) => lab.world().land[j].type, p),
      "池塘",
    );
  }
  await page.waitForTimeout(1300);
  const hit = await page.evaluate(() => {
    const { v } = lab;
    const pick = v.scene.pick(
      innerWidth / 2,
      innerHeight / 2,
      (m) => m.name === "plot" || m.name === "forest floor",
    );
    return [pick.pickedMesh?.name, pick.pickedPoint?.y];
  });
  await page.screenshot({ path: "/tmp/deep.jpg" });
  console.log(hit);
  assert.equal(hit[0], "plot");
  assert.ok(Math.abs(hit[1] + 2.88) < 0.001);
  await lay("拆除 $10", 112);
  const row = await page.evaluate(() =>
    lab
      .world()
      .land.slice(111, 114)
      .map((t) => t.type),
  );
  assert.deepEqual(row, ["池塘", "草地", "池塘"]);
  assert.deepEqual(errors, []);
  console.log("PASS", row);
} finally {
  await browser.close();
}
