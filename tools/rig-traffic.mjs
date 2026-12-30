import { chromium } from "playwright";
import { fresh, demo } from "../src/world.ts";
import assert from "node:assert/strict";
import fs from "node:fs";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  p.setDefaultTimeout(90000);
  const url = (process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2";
  const requests = [],
    errors = [],
    report = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.route("**/*.glb*", (r) => {
    requests.push(new URL(r.request().url()).pathname.split("/").at(-1));
    return r.continue();
  });
  for (const w of [null, fresh(), demo("北極茴魚")]) {
    requests.length = 0;
    if (w)
      await p.evaluate(
        (world) =>
          localStorage.setItem(
            "biosphere.1.自動",
            JSON.stringify({ world, date: "2026-12-29" }),
          ),
        w,
      );
    const start = Date.now();
    await p.goto(url);
    await p.waitForFunction(
      () =>
        window.lab?.frames.length >= 4 && !document.querySelector("#arrival"),
    );
    const elapsed = Date.now() - start;
    await p.tap("#pause");
    const animals = await p.evaluate(() =>
      lab.world().animals.map((a) => a.species),
    );
    const species = w
      ? w.animals.map((a) => a.species)
      : demo().animals.map((a) => a.species);
    assert.deepEqual(animals, species);
    const files = [...requests].sort();
    const bytes = files.reduce((n, f) => n + fs.statSync("dist/" + f).size, 0);
    report.push({ animals, files, bytes, elapsed });
    console.log(animals, files, bytes, elapsed);
    if (!process.env.BASELINE)
      assert.deepEqual(
        files,
        w ? (animals.length ? ["grayling-far.glb"] : []) : ["river-far.glb"],
      );
  }
  assert.deepEqual(errors, []);
  fs.writeFileSync(process.env.OUT, JSON.stringify(report, null, 2) + "\n");
} finally {
  await browser.close();
}
