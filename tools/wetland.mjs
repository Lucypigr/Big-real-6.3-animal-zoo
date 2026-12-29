import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await b.newPage({
    viewport: { width: 960, height: 540 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 160));
  });
  page.on("dialog", (d) => d.accept());
  page.setDefaultTimeout(75000);
  await page.goto((process.env.URL || "http://localhost:4173") + "/?gl2&lab");
  await page.waitForFunction(() => window.lab?.frames.length > 3);
  const tap = (name) => page.getByRole("button", { name, exact: true }).tap();
  await tap("暫停");
  for (const [name, p, radius, beta, alpha, dx, dz] of [
    ["示範園", 114, 15, 0.68, -1.2, -0.8, 0],
    ["錦鯉池", 97, 11, 0.49, -1.25, 0, 0],
    ["三棲谷地", 65, 8, 0.85, -1.2, -1.5, 1.4],
    ["三棲谷地", 85, 5.2, 1.06, 1.2, 0, 0],
  ]) {
    await tap("存檔");
    await tap(name);
    const before = await page.evaluate(() => lab.world());
    await page.evaluate(
      ({ p, radius, beta, alpha, dx, dz }) => {
        const v = lab.v,
          cam = v.cam;
        const aim = v.position(p);
        aim.x += dx;
        aim.z += dz;
        cam.target.copyFrom(aim);
        Object.assign(cam, { radius, beta, alpha });
      },
      { p, radius, beta, alpha, dx, dz },
    );
    await page.waitForFunction(() => lab.v.scene.isReady());
    await page.waitForTimeout(900);
    const info = await page.evaluate(() => {
      const v = lab.v;
      return v.scene.meshes
        .filter((m) => ["marsh", "gravel bank", "pondSurface"].includes(m.name))
        .map((m) => [m.name, m.getTotalIndices() / 3]);
    });
    console.log(p, info);
    assert.deepEqual(await page.evaluate(() => lab.world()), before);
    await page.screenshot({
      path: "/tmp/" + (process.env.TAG || "wet") + p + ".jpg",
      quality: 92,
    });
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
