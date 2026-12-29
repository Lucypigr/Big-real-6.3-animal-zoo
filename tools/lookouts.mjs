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
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("dialog", (d) => d.accept());
  page.setDefaultTimeout(60000);
  await page.goto(process.env.URL + "/?lab&gl2");
  await page.waitForFunction(() => window.lab?.frames.length > 3);
  const tap = (name) => page.getByRole("button", { name, exact: true }).tap();
  await tap("暫停");
  await tap("存檔");
  await tap("八景園");
  await tap("全園");
  const state = () => page.evaluate(() => lab.world());
  const initial = await state();
  const shot = async (name) =>
    page.screenshot({ path: out + "/" + name + ".jpg" });
  await page.waitForFunction(() => lab.v.scene.isReady());
  const built = await page.evaluate(() => {
    const meshes = lab.v.scene.meshes;
    const decks = meshes.filter(
      (m) =>
        m.metadata?.deck !== undefined && m.material?.name === "cedar joinery",
    );
    return decks.map((m) => {
      const colors = m.getVerticesData("color");
      return {
        id: m.metadata.deck,
        distinct: new Set(colors.filter((_, i) => i % 4 === 0)).size,
        grain: m.material.diffuseTexture.name,
        complete: colors.length === 4 * m.getTotalVertices(),
      };
    });
  });
  assert.equal(new Set(built.map((d) => d.id)).size, 8);
  assert.equal(built.length, 8);
  assert.ok(
    built.every((d) => d.distinct >= 3 && d.grain === "cedar" && d.complete),
  );
  await shot("all");
  for (const [id, label] of [
    [51, "錦鯉"],
    [96, "目前看不到動物"],
    [143, "白腹海鵰"],
  ]) {
    await tap("全園");
    assert.match(await page.locator("output").textContent(), /點選觀景臺/);
    const point = await page.evaluate(async (id) => {
      const v = lab.v;
      if (id === 143) {
        v.cam.target.copyFrom(v.position(id));
        v.cam.target.y += 1.7;
        v.cam.beta = 1.23;
        v.cam.radius = 7;
      }
      await new Promise((r) =>
        requestAnimationFrame(() => requestAnimationFrame(r)),
      );
      const root = v.scene.meshes.find(
        (m) => m.name === "nameboard" && m.parent.metadata === id,
      );
      const vec = root.getAbsolutePosition();
      const proj = vec.constructor.Project(
        vec,
        v.cam.getWorldMatrix().constructor.Identity(),
        v.scene.getTransformMatrix(),
        v.cam.viewport.toGlobal(innerWidth, innerHeight),
      );
      return [proj.x, proj.y];
    }, id);
    if (id === 143) await shot("sign");
    await page.touchscreen.tap(...point);
    await page.waitForTimeout(800);
    const text = await page.locator("output").textContent();
    console.log(id, point, text);
    assert.ok(text.includes(label), text);
    await shot(String(id));
  }
  await tap("營運");
  await tap("展區客流");
  const decks = page.locator("[data-deck]");
  assert.equal(await decks.count(), 8);
  assert.match(await decks.nth(5).textContent(), /^觀景臺 6/);
  await decks.nth(5).tap();
  await page.waitForTimeout(500);
  assert.match(await page.locator("output").textContent(), /白腹海鵰/);
  assert.deepEqual(await state(), initial);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
