import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  p.setDefaultTimeout(90000);
  await p.goto(process.env.URL + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 3);
  const tap = (name) => p.getByRole("button", { name, exact: true }).tap();
  const state = () => p.evaluate(() => lab.world());
  await tap("暫停");
  await tap("存檔");
  await tap("示範園含幼體");
  await tap("三棲谷地");
  const initial = await state();
  assert.equal(initial.animals.length, 4);
  assert.equal(initial.animals.filter((a) => a.rearedSince === 0).length, 3);
  await tap("1×");
  await tap("2×");
  await tap("繼續");
  await p.waitForFunction(() => lab.world().time >= 700);
  await tap("暫停");
  const snapshot = await state();
  console.log(
    snapshot.time,
    snapshot.views,
    snapshot.sales,
    snapshot.land.filter((c) => c.type === "觀景臺").map((c) => c.sightings),
  );
  assert.ok(
    snapshot.sales > 0 &&
      snapshot.land
        .filter((c) => c.type === "觀景臺")
        .every((c) => c.sightings > 0),
  );
  await p.screenshot({ path: "/tmp/valley18.jpg" });
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), snapshot);
  await p.setViewportSize({ width: 390, height: 844 });
  await tap("營運");
  await tap("展區客流");
  const rows = p.locator("button[data-deck]");
  assert.equal(await rows.count(), 3);
  console.log(await rows.allTextContents());
  await p.screenshot({ path: "/tmp/traffic18.jpg" });
  await rows.first().tap();
  await p.waitForFunction(() =>
    document.querySelector("output").textContent.includes("錦鯉"),
  );
  await p.waitForFunction(() =>
    lab.v.scene.transformNodes.some(
      (m) => m.name === "actor" && m.metadata.id === 1 && m.metadata.lod === "",
    ),
  );
  const radius = () => p.evaluate(() => lab.v.cam.radius);
  const fit = await radius();
  assert.ok(fit > 1.1);

  await p.screenshot({ path: "/tmp/pond18.jpg" });
  assert.deepEqual(await state(), snapshot);
  await tap("放大");
  await p.waitForTimeout(700);
  assert.ok((await radius()) < fit);
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
