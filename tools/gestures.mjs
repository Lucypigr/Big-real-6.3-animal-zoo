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
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const cdp = await page.context().newCDPSession(page);
  page.setDefaultTimeout(90000);
  await page.goto((process.env.URL || "http://localhost:4173") + "/?lab&gl2");
  await page.waitForFunction(() => window.lab?.frames.length > 5);
  await page.tap("#pause");
  const state = () =>
    page.evaluate(() => {
      let c = lab.v.cam;
      return {
        alpha: c.alpha,
        radius: c.radius,
        x: c.target.x,
        z: c.target.z,
        money: lab.world().cash,
        time: lab.world().time,
      };
    });
  const gesture = async (points, cancel = false) => {
    const send = (type, xs) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: xs.map((x, id) => ({ x, y: 190, id })),
      });
    await send("touchStart", points[0]);
    for (const p of points.slice(1)) await send("touchMove", p);
    await send(cancel ? "touchCancel" : "touchEnd", []);
  };
  const a = await state();
  await gesture([
    [330, 490],
    [320, 500],
    [295, 525],
    [260, 560],
    [220, 600],
  ]);
  await page.waitForTimeout(600);
  const b = await state();
  await gesture([
    [280, 490],
    [300, 510],
    [325, 535],
    [360, 570],
    [390, 600],
  ]);
  await page.waitForTimeout(600);
  const c = await state();
  for (let i = 0; i < 3; i++)
    await gesture([[720], [630], [480], [345], [180], [80]], i === 1);
  await page.waitForTimeout(1800);
  const d = await state();
  console.log({ a, b, c, d, errors });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.tap("#home");
  await page.getByRole("button", { name: "營運", exact: true }).tap();
  await page.screenshot({ path: "/tmp/portrait.jpg" });
  assert.ok(b.radius < a.radius);
  assert.ok(Math.hypot(c.x - b.x, c.z - b.z) > 0.1);
  assert.ok(Math.abs(d.alpha - c.alpha) > 2 * Math.PI);
  assert.equal(a.time, d.time);
  assert.equal(a.money, d.money);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
