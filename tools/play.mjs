import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: [
    "--no-sandbox",
    "--enable-unsafe-swiftshader",
    "--disable-dev-shm-usage",
  ],
});
try {
  const page = await browser.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true,
  });
  page.on("console", (m) => {
    if (m.type() !== "warning") console.log(m.text().slice(0, 200));
  });
  page.on("pageerror", (e) => console.error(e.message));
  page.on("dialog", (d) => d.accept());
  page.setDefaultTimeout(90000);
  await page.goto("http://localhost:4173/?lab&gl2");
  await page.waitForFunction(() => !!window.lab);
  const tap = async (name) => {
    const b = await page.getByText(name, { exact: true }).boundingBox();
    if (!b) throw Error(name);
    await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
  };
  await tap("暫停");
  await tap("存檔");
  await tap("空地新園");
  const world = () => page.evaluate(() => lab.world());
  assert.equal((await world()).animals.length, 0);
  async function build(tab, button, points) {
    await tap(tab);
    await tap(button);
    for (const p of points) {
      const [x, y] = await page.evaluate((p) => {
        const { v } = lab,
          vec = v.position(p),
          V = vec.constructor;
        const r = V.Project(
          vec,
          v.cam.getWorldMatrix().constructor.Identity(),
          v.scene.getTransformMatrix(),
          v.cam.viewport.toGlobal(innerWidth, innerHeight),
        );
        return [r.x, r.y];
      }, p);
      await page.touchscreen.tap(x, y);
      const w = await world();
      console.log(
        p,
        button,
        x,
        y,
        w.land[p].type,
        await page.locator("output").textContent(),
      );
      if (button.startsWith("灣鱷")) assert.equal(w.animals.length, 1);
      else assert.ok(button.startsWith(w.land[p].type));
    }
  }
  await build("建造", "步道 $20", [22, 37]);
  await build("建造", "觀景臺 $150", [52]);
  await build("建造", "茶屋 $280", [51]);
  await build("建造", "圍欄 $45", [67]);
  await build("地景", "池塘 $80", [83]);
  await build("照護", "食臺 $90", [81]);
  await build("照護", "灣鱷 $500", [82]);
  await tap("營運");
  await tap("開園");
  await tap("營運");
  await tap("1×");
  await tap("2×");
  await tap("繼續");
  await page.waitForFunction(
    () => lab.world().sales > 0 && lab.world().views > 0,
  );
  await tap("暫停");
  const before = await world();
  await tap("存檔");
  await tap("存入甲");
  await page.reload();
  await page.waitForFunction(() => !!window.lab);
  await tap("暫停");
  await tap("存檔");
  await tap("載入甲");
  const after = await world();
  assert.deepEqual(after, before);
  console.log("PASS", after.time, after.views, after.sales, after.cash);
  await page.screenshot({ path: "/tmp/touch.jpg" });
} finally {
  await browser.close();
}
