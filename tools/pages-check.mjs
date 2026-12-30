// Run only against the static candidate, with a clean disposable browser profile.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { catalog } from "../src/fauna.ts";
import { extinct } from "../src/institute.ts";
const base = new URL(process.env.URL);
if (!base.pathname.endsWith("/")) base.pathname += "/";
assert.ok(base.pathname.endsWith("/Big-real-6.3-animal-zoo/"));
const revision = createHash("sha256")
  .update(readFileSync("dist/era.js"))
  .update(readFileSync("dist/forecast.worker.js"))
  .digest("hex").slice(0,16);
const errors = [],
  seen = new Set();
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  page.setDefaultTimeout(120000);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (!r.url().startsWith("http")) return;
    if (!r.ok() || !r.url().startsWith(base.href))
      errors.push(r.status() + " " + r.url());
    const loaded = new URL(r.url());
    if(loaded.pathname.endsWith("/era.js")&&loaded.searchParams.get("v")!==revision)
      errors.push("stale runtime URL " + loaded.href);
    const relative = loaded.pathname.slice(base.pathname.length);
    if (relative.endsWith(".glb")) {
      const hash = createHash("sha256").update(readFileSync("dist/" + relative)).digest("hex");
      if (loaded.searchParams.get("v") !== hash.slice(0,16))
        errors.push("stale model URL " + loaded.href);
    }
    seen.add(relative);
  });
  page.on("dialog", (d) => d.accept());
  const tap = (name) => page.getByRole("button", { name, exact: true }).tap();
  await page.goto(base.href + "?lab&gl2");
  await page.waitForFunction(() => window.lab?.frames.length > 3);
  await tap("暫停");
  await tap("更多");await tap("示範園區");
  const count = () => page.locator(".roster-search small").innerText();
  assert.equal(await count(), Object.keys(catalog).length + " 種符合");
  await page.getByLabel("篩選物種").selectOption("史前");
  assert.equal(
    await count(),
    Object.keys(catalog).filter(extinct).length + " 種符合",
  );
  for (const id of ["river", "entrance", "outer"]) {
    if (id === "river") await tap("上一層");
    else await tap("更多");
    await tap("存檔");
    const file = "docs/device-" + id + ".json",
      expected = JSON.parse(readFileSync(file)).world;
    const handle = page.waitForEvent("filechooser");
    await tap("匯入");
    await (await handle).setFiles(file);
    await page.waitForFunction(
      (seed) =>
        lab.world().seed === seed && document.querySelector("section").hidden,
      expected.seed,
    );
    assert.deepEqual(await page.evaluate(() => lab.world()), expected);
    if (id === "entrance") {
      await tap("營運");
      await tap("遊客與服務");await tap("餐飲與衛生站");
      await tap("入口雙站方案");
      await tap("巡迴雙站 $780");
      const next = await page.evaluate(() => lab.world());
      assert.equal(next.cash, expected.cash - 780);
      assert.ok(next.parties && next.keeper.cart);
      assert.equal(next.amenities.sites[6].kind, "公廁");
      assert.equal(next.amenities.sites[8].kind, "飲水站");
      if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
    }
    console.log(
      id,
      expected.time,
      expected.guests.length,
      expected.animals.length,
    );
  }
  await tap("繼續");
  await page.waitForFunction(() => lab.world().time > 15180);
  const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");
  assert.ok(
    seen.has("era.js") && Array.from(seen).some((k) => k.endsWith(".glb")),
  );
  for (const file of ["era.js", "forecast.worker.js", "index.html"]) {
    const response = await page.request.get(base.href + file);
    assert.equal(response.status(), 200);
    const digest = hash(await response.body());
    assert.equal(digest, hash(readFileSync("dist/" + file)));
    console.log(file, digest);
  }
  assert.deepEqual(errors, []);
  console.log("PASS", seen.size);
} finally {
  await browser.close();
}
