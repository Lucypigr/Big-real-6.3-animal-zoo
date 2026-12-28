import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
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
  page.on("dialog", (d) => d.accept());
  page.setDefaultTimeout(90000);
  await page.goto((process.env.URL || "http://localhost:4173") + "/?lab&gl2");
  await page.waitForFunction(() => window.lab?.world().time > 50);
  const tap = async (name) =>
    page.getByRole("button", { name, exact: true }).tap();
  const world = () => page.evaluate(() => lab.world());
  await tap("暫停");
  const original = await world();
  await tap("存檔");
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    tap("匯出"),
  ]);
  const data = await readFile(await download.path());
  assert.deepEqual(JSON.parse(data).world, original);
  await tap("空地新園");
  const empty = await world();
  assert.equal(empty.animals.length, 0);
  await tap("存檔");
  async function restore(buffer) {
    const [input] = await Promise.all([
      page.waitForEvent("filechooser"),
      tap("匯入"),
    ]);
    await input.setFiles({
      name: "霧溪谷.json",
      mimeType: "application/json",
      buffer,
    });
  }
  await restore(Buffer.from("{"));
  await page.waitForFunction(() =>
    document.querySelector("output").innerText.includes("無法讀取"),
  );
  assert.deepEqual(await world(), empty);
  await restore(data);
  await page.waitForFunction(() => lab.world().animals.length > 0);
  assert.deepEqual(await world(), original);
  assert.deepEqual(errors, []);
  console.log("PASS portable", original.time, data.length);
} finally {
  await browser.close();
}
