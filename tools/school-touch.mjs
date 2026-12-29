import percids from "../src/percids.json" with { type: "json" };
import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import profiles from "../src/salmonids.json" with { type: "json" };
const out = process.env.OUT || "/tmp/school-touch";
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const portrait = { width: 390, height: 844 },
    landscape = { width: 844, height: 390 };
  const page = await browser.newPage({
    viewport: portrait,
    isMobile: true,
    hasTouch: true,
  });
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  page.on("dialog", (d) => d.accept());
  page.setDefaultTimeout(90000);
  const tap = (name) => page.getByRole("button", { name, exact: true }).tap();
  await page.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await page.waitForFunction(
    () => window.lab?.frames.length > 4 && !document.querySelector("#arrival"),
  );
  await tap("暫停");
  for (const [name, { asset }] of Object.entries({
    ...profiles,
    ...percids.species,
    錦鯉: { asset: "koi" },
  })) {
    if (process.env.ONLY && !process.env.ONLY.split(",").includes(asset))
      continue;
    console.log("select", name);
    await tap("存檔");
    await tap("示範園含幼體");
    await tap(name + "池");
    const before = await page.evaluate(() => lab.world());
    await tap("營運");
    await tap("動物清單");
    await tap(name + " 1");
    await tap("魚群同框");
    const check = async (suffix) => {
      await page.waitForFunction(
        () =>
          lab.v.school.length === 3 &&
          lab.v.scene.isReady() &&
          document.querySelectorAll(".fish-tag").length === 3 &&
          document.querySelector("output").textContent.includes("3 尾同框"),
      );
      const points = await page.evaluate(() =>
        [...document.querySelectorAll(".fish-tag")].map((n) => {
          const { x, y } = n.getBoundingClientRect();
          return [
            n.textContent,
            Math.round(x),
            Math.round(y),
            document.elementFromPoint(x + 22, y + 22) === n,
          ];
        }),
      );
      console.log(asset, suffix, points);
      await page.screenshot({ path: out + "/" + asset + suffix + ".jpg" });
      assert.ok(points.every((p) => p[3]));
    };
    if (page.viewportSize().width === portrait.width) {
      await check("-portrait");
      await page.setViewportSize(landscape);
      await page.waitForFunction(
        () => lab.v.engine.getAspectRatio(lab.v.cam) > 1,
      );
    }
    await check("-wide");
    assert.deepEqual(await page.evaluate(() => lab.world()), before);
    await tap("繼續");
    await page.waitForFunction(() => lab.world().time >= 12);
    await tap("暫停");
    await check("-swim");
    await tap("追蹤魚隻 2");
    await page.waitForFunction(
      (name) =>
        !lab.v.school.length &&
        !document.querySelector(".fish-tag") &&
        document.querySelector("output").textContent.includes(name + " 2 ·"),
      name,
    );
    await tap("全園");
  }
  assert.deepEqual(errors, []);
  console.log("passed");
} finally {
  await browser.close();
}
