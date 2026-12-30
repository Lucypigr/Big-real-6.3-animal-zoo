import { tick } from "../src/world.ts";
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
  page.setDefaultTimeout(75000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("dialog", (d) => d.accept());
  const tap = async (name) => {
    console.log(name);
    await page.getByRole("button", { name, exact: true }).tap();
  };
  await page.goto(process.env.URL + "/?lab&gl2");
  await page.waitForFunction(() => window.lab?.frames.length > 3);
  await tap("暫停");
  await tap("存檔");
  await tap("哈斯特鷹園");
  const w = await page.evaluate(() => lab.world());
  while (w.time < 6000 && !w.animals[0].memory) tick(w);
  assert.equal(w.animals[0].memory?.at, w.time);
  assert.ok(w.animals.every((a) => a.contact && !a.path.length));
  await page.evaluate((w) => {
    Object.assign(lab.world(), w);
    lab.v.reset();
  }, w);
  await tap("營運");
  await tap("動物清單");
  await tap("哈斯特鷹 1");
  await page.waitForFunction(() =>
    document.querySelector("#needs").innerText.includes("累計 1 次"),
  );
  console.log(await page.locator("#needs").innerText());
  await tap("雙隻同框");
  await page.waitForFunction(
    () =>
      document.querySelector("output").innerText.includes("互動中") &&
      lab.v.scene.isReady() &&
      lab.v.scene.transformNodes.filter(
        (m) =>
          m.name === "actor" &&
          [1, 2].includes(m.metadata?.id) &&
          m.metadata.lod === "",
      ).length === 2,
  );
  await page.screenshot({ path: process.env.OUT + "/meeting.jpg" });
  assert.deepEqual(await page.evaluate(() => lab.world()), w);
  assert.deepEqual(errors, []);
  console.log("PASS", w.time);
} finally {
  await browser.close();
}
