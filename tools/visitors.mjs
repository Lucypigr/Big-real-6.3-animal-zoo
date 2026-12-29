import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({ viewport: { width: 800, height: 500 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(90000);
  await page.goto((process.env.URL || "http://localhost:4173") + "/?lab&gl2");
  await page.waitForFunction(() => window.lab?.world().guests.length);
  if (process.env.RAIN)
    for (const name of ["營運", "降雨 90 秒", "營運"])
      await page.getByRole("button", { name, exact: true }).click();
  for (const label of ["1×", "2×"])
    await page.getByText(label, { exact: true }).click();
  await page.waitForFunction(
    () =>
      lab.world().land[52].queue.length >= 2 &&
      lab.world().land[50].queue.length > 0,
  );
  await page.locator("#pause").dispatchEvent("click");
  for (const [p, angle, name] of [
    [52, 1.09, "lookout"],
    [50, -1.05, "tea"],
  ]) {
    console.log(
      await page.evaluate(
        ({ p, angle }) => {
          const { cam, position, scene } = lab.v;
          const target = position(p);
          target.y += 1;
          cam.setTarget(target);
          cam.alpha = angle;
          cam.radius = 4;
          cam.beta = 1.39;
          return [
            lab.world().time,
            lab.world().land[p].queue,
            scene.meshes.filter((m) => m.name === "visitor-body").length,
          ];
        },
        { p, angle },
      ),
    );
    await page.waitForTimeout(2800);
    if (process.env.RAIN)
      assert.ok(
        await page.evaluate(() =>
          lab.v.scene.meshes.some(
            (m) => m.name === "visitor-slicker" && m.isEnabled(),
          ),
        ),
      );
    await page.screenshot({
      path: "/tmp/" + (process.env.RAIN ? "rain-" : "") + name + ".jpg",
    });
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
