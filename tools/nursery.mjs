import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  p.on("pageerror", (e) => {
    console.log(e.message);
    errors.push(e.message);
  });
  p.on("dialog", (d) => d.accept());
  p.setDefaultTimeout(65000);
  await p.goto(process.env.URL + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 4);
  const tap = (name) => p.getByRole("button", { name, exact: true }).tap();
  await tap("暫停");
  await tap("存檔");
  await tap("示範園含幼體");
  await tap("白腹海鵰園");
  const initial = await p.evaluate(() => lab.world());
  assert.equal(initial.animals[0].rearedSince, 0);
  assert.equal(initial.animals[1].rearedSince, undefined);
  await tap("營運");
  await tap("動物清單");
  await tap("白腹海鵰 1");
  await p.waitForFunction(() =>
    document.querySelector("#needs")?.textContent.includes("幼年"),
  );
  assert.equal(await p.locator("#maturity").isVisible(), true);
  await tap("白腹海鵰 2");
  await p.waitForFunction(
    () =>
      document.querySelector("#needs")?.textContent.includes("成年") &&
      document.querySelector("#maturity").hidden,
  );
  await tap("白腹海鵰 1");
  await p.waitForFunction(() =>
    document.querySelector("#needs")?.textContent.includes("幼年"),
  );
  await p.screenshot({ path: "/tmp/juvenile-portrait.jpg" });
  await tap("雙隻同框");
  await p.waitForFunction(() =>
    document.querySelector("output").textContent.includes("幼年／成年"),
  );
  assert.deepEqual(await p.evaluate(() => lab.world()), initial);
  await p.setViewportSize({ width: 844, height: 390 });
  await p.waitForTimeout(1700);
  await p.screenshot({ path: "/tmp/juvenile-pair.jpg" });
  await tap("繼續");
  await p.waitForFunction(() => lab.world().time >= 30);
  await tap("暫停");
  await tap("營運");
  await tap("動物清單");
  await tap("白腹海鵰 1");
  await p.waitForFunction(() => document.querySelector("#maturity")?.value > 0);
  console.log(await p.locator("#needs").textContent());
  await p.screenshot({ path: "/tmp/juvenile-panel.jpg" });
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
