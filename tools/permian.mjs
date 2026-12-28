import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({ viewport: { width: 980, height: 610 } });
  page.on("pageerror", (e) => console.error(e.message));
  page.on("dialog", (d) => d.accept());
  page.setDefaultTimeout(120000);
  await page.goto((process.env.URL || "http://localhost:4173") + "/?lab&gl2");
  await page.waitForFunction(() => window.lab?.frames.length > 3);
  const click = async (name) =>
    page.getByRole("button", { name, exact: true }).click();
  await click("存檔");
  await click("二疊紀園");
  await click("追蹤");
  await page.waitForFunction(
    () => lab.v.cam.radius < 6 && lab.world().time > 40,
  );
  assert.equal(
    await page.evaluate(() => lab.world().animals[0].species),
    "異齒龍",
  );
  await page.screenshot({ path: "docs/sail.jpg" });
  await page.mouse.move(475, 320);
  await page.mouse.down();
  await page.mouse.move(280, 330, { steps: 3 });
  await page.mouse.up();
  await page.waitForTimeout(2000);
  console.log(
    await page.evaluate(() => [
      lab.world().time,
      lab.v.cam.alpha,
      lab.world().animals[0].action,
    ]),
  );
  await page.screenshot({ path: "docs/sail-side.jpg" });
} finally {
  await browser.close();
}
