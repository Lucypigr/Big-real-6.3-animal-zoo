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
  await tap("錦鯉池");
  await tap("建造");
  await tap("拆除 $10");
  const [x, y] = await page.evaluate(() => {
    const { v } = lab,
      vec = v.position(114);
    const point = vec.constructor.Project(
      vec,
      v.cam.getWorldMatrix().constructor.Identity(),
      v.scene.getTransformMatrix(),
      v.cam.viewport.toGlobal(innerWidth, innerHeight),
    );
    return [point.x, point.y];
  });
  await page.touchscreen.tap(x, y);
  const world = () => page.evaluate(() => lab.world());
  const w = await world();
  assert.equal(w.land[114].type, "草地");
  assert.equal(w.land[80].type, "食臺");
  assert.equal(w.land[80].stock, 10);
  await tap("1×");
  await tap("2×");
  await tap("繼續");
  await page.waitForFunction(() => lab.world().time >= 320);
  await tap("暫停");
  const end = await world();
  assert.equal(end.land[80].stock, 7);
  assert.ok(end.animals.every((a) => a.health === 100 && a.hunger < 45));
  assert.ok(end.views > 0 && end.sales > 0);
  assert.deepEqual(errors, []);
  console.log(
    "PASS",
    end.time,
    end.land[80].stock,
    end.animals.map((a) => [a.id, a.health, a.hunger]),
    end.views,
    end.sales,
  );
} finally {
  await browser.close();
}
