import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT;
fs.mkdirSync(out, { recursive: true });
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
  page.setDefaultTimeout(60000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const tap = (text) =>
    page.getByRole("button", { name: text, exact: true }).tap();
  const ready = () =>
    page.waitForFunction(
      () =>
        !document.querySelector("#arrival") && window.lab?.frames.length >= 5,
    );
  const stats = () =>
    page.evaluate(() => ({
      setting: lab.v.setting,
      width: lab.v.engine.getRenderWidth(),
      height: lab.v.engine.getRenderHeight(),
      shadow: lab.v.scene.shadowsEnabled,
      filter:
        lab.v.scene.getMeshByName("forest floor").material.diffuseTexture
          .anisotropicFilteringLevel,
    }));
  const shot = (name) =>
    page.screenshot({ path: out + "/" + name + ".jpg", quality: 92 });
  const url = process.env.URL + "/?lab&gl2";
  let failed = false;
  await page.route("**/river-far.glb*", async (route) => {
    if (!failed) {
      return route.fulfill({ status: 404, body: "Unavailable" });
    }
    return route.continue();
  });
  await page.goto(url);
  await page.waitForFunction(() =>
    document.querySelector("#stage")?.textContent.includes("無法載入"),
  );
  await page.waitForTimeout(900);
  assert.match(await page.locator("#stage").textContent(), /無法載入/);
  failed = true;
  await shot("retry");
  await page.tap("#retry");
  await ready();
  await page.tap("#pause");
  const world = () => page.evaluate(() => lab.world());
  const initial = await world(),
    normal = await stats();
  assert.equal(normal.setting, 0);
  await tap("營運");
  for (const [name, id, filter, shadow] of [
    ["高畫質", 1, 4, true],
    ["極致", 2, 4, true],
    ["平衡", 0, 2, false],
    ["輕量", 3, 1, false],
  ]) {
    await tap(name);
    const state = await stats();
    console.log(name, state);
    assert.equal(state.setting, id);
    assert.equal(state.filter, filter);
    assert.equal(state.shadow, shadow);
    assert.equal(await page.locator("section button.on").textContent(), name);
    if (id === 3) assert(state.width < normal.width);
  }
  await shot("options");
  await page.tap("#track");
  await page.tap("#out");
  await page.waitForFunction(() =>
    lab.v.scene.transformNodes.some(
      (n) =>
        n.name === "actor" && n.metadata.id === 1 && n.metadata.lod === "-mid",
    ),
  );
  await page.waitForTimeout(850);
  await shot("light");
  assert.deepEqual(await world(), initial);
  await tap("存檔");
  await tap("存入甲");
  const key = await page.evaluate(() =>
    Object.keys(localStorage).find((k) => k.endsWith("甲")),
  );
  assert(key);
  const stored = () => page.evaluate((k) => localStorage.getItem(k), key);
  const save = await stored();
  assert(save);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route(/\/era\.js(?:\?v=[a-f0-9]+)?$/, (r) => r.abort(), { times: 1 });
  await page.reload();
  await page.waitForFunction(() =>
    document.querySelector("#stage")?.textContent.includes("無法載入"),
  );
  await shot("offline");
  assert.equal(await stored(), save);
  await page.tap("#retry");
  await ready();
  await page.tap("#pause");
  assert.equal((await stats()).setting, 3);
  await tap("存檔");
  let accepted = false;
  page.once("dialog", async (dialog) => {
    assert.match(dialog.message(), /載入.*進度/);
    accepted = true;
    await dialog.accept();
  });
  await tap("載入甲");
  assert(accepted);
  assert.deepEqual(await world(), initial);
  await tap("營運");
  await tap("平衡");
  await page.reload();
  await ready();
  assert.equal((await stats()).setting, 0);
  assert.equal(await stored(), save);
  assert.deepEqual(errors, []);
  console.log("PASS");
} finally {
  await browser.close();
}
