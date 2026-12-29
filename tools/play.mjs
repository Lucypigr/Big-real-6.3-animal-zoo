import { catalog } from "../src/world.ts";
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
const subject = process.env.FISH || (process.env.KOI ? "錦鯉" : "灣鱷");
const fish = catalog[subject].domain === "水生";
try {
  const page = await browser.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true,
  });
  page.on("console", (m) => {
    if (m.type() !== "warning") console.log(m.text().slice(0, 200));
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("dialog", (d) => d.accept());
  page.setDefaultTimeout(90000);
  await page.goto((process.env.URL || "http://localhost:4173") + "/?lab&gl2");
  await page.waitForFunction(() => !!window.lab);
  const tap = async (name) => {
    await page.getByRole("button", { name, exact: true }).tap();
  };
  await tap("暫停");
  await tap("存檔");
  await tap("空地新園");
  const world = () => page.evaluate(() => lab.world());
  assert.equal((await world()).animals.length, 0);
  async function build(tab, button, points) {
    await tap(tab);
    if (process.env.YOUNG && button.startsWith(subject)) await tap("引進幼體");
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
      if (button.startsWith(subject)) assert.equal(w.animals.length, 1);
      else if (button.startsWith("升高")) assert.equal(w.land[p].h, 1);
      else if (button.startsWith("降低")) assert.equal(w.land[p].h, 0);
      else if (button.startsWith("補料")) assert.equal(w.land[p].stock, 20);
      else assert.ok(button.startsWith(w.land[p].type));
    }
  }
  await build("建造", "步道 $20", [22, 37]);
  await build("建造", "觀景臺 $150", [52]);
  await build("建造", "茶屋 $280", [51]);
  const fence = [];
  for (let i = 4; i <= 10; i++)
    for (let j = 4; j <= 8; j++)
      if (i === 4 || i === 10 || j === 4 || j === 8) fence.push(15 * j + i);
  await build("建造", "圍欄 $45", fence);
  await build("地景", "升高 $10", [110]);
  await build("地景", "降低 $10", [110]);
  await build("地景", "池塘 $80", fish ? [82, 83, 97, 98] : [83]);
  await build("照護", "食臺 $90", [81]);
  await build("照護", "補料 $35", [81]);
  await build("照護", subject + " $" + catalog[subject].cost, [82]);
  assert.equal((await world()).animals[0].species, subject);
  await tap("營運");
  await tap("聘請補給員");
  assert.equal((await world()).staff, true);
  await tap("開園");
  assert.equal((await world()).open, true);
  await tap("營運");
  await tap("1×");
  await tap("2×");
  await tap("繼續");
  await page.waitForFunction(
    () =>
      lab.world().sales > 0 &&
      lab.world().views > 0 &&
      lab.world().land[81].stock < 20 &&
      lab.world().animals[0].thirst < 40,
  );
  await tap("暫停");
  await tap("營運");
  await tap("建園指引");
  assert.match(await page.locator("#guide").innerText(), /9 \/ 9/);
  await page.screenshot({
    path: process.env.FISH
      ? "/tmp/" + catalog[subject].asset + "-guide.jpg"
      : fish
        ? "/tmp/pond-guide.jpg"
        : "/tmp/guide.jpg",
  });
  await tap("關閉");
  assert.equal(await page.locator("section").isVisible(), false);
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
  assert.equal(after.staff, true);
  if (process.env.YOUNG) {
    assert.equal(after.animals[0].rearedSince, 0);
    await tap("營運");
    await tap("動物清單");
    await tap(subject + " 1");
    await page.waitForFunction(() =>
      document.querySelector("#needs")?.innerText.includes("距成年"),
    );
    await page.screenshot({ path: "/tmp/growth-menu.jpg" });
    await tap("營運");
    await tap("營運");
  }
  assert.equal(after.land.filter((c) => c.type === "圍欄").length, 20);
  assert.deepEqual(errors, []);
  console.log("CARE", after.animals[0], after.land[81].stock);
  console.log("PASS", after.time, after.views, after.sales, after.cash);
  await page.screenshot({
    path: process.env.FISH
      ? "/tmp/" + catalog[subject].asset + "-touch.jpg"
      : fish
        ? "/tmp/pond-touch.jpg"
        : "/tmp/touch.jpg",
  });
} finally {
  await browser.close();
}
