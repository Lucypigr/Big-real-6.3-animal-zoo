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
  const maps = [];
  p.on("request", (r) => {
    const f = r.url().split("/").pop();
    if (/^grass_.*|^grassy_/.test(f)) maps.push(f);
  });
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 240));
  });
  await p.goto(process.env.URL + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 3);
  const tap = (name) => p.getByRole("button", { name, exact: true }).tap();
  const state = () => p.evaluate(() => lab.world());
  await tap("暫停");
  await tap("存檔");
  await tap("示範園含幼體");
  await tap("三棲谷地");
  await tap("營運");
  const before = await state();
  const inspect = async (level, relief) => {
    await p.waitForFunction(
      ({ level, relief }) => {
        const { scene, setting } = lab.v;
        return (
          setting === level &&
          scene.isReady() &&
          ["a8bb77", "857463"].every((name) => {
            const mat = scene.getMaterialByName(name);
            return (
              mat.diffuseTexture.isReady() &&
              (relief ? mat.bumpTexture?.isReady() : !mat.bumpTexture)
            );
          })
        );
      },
      { level, relief },
    );
    const normals = await p.evaluate(() =>
      lab.v.scene.textures
        .filter((t) => t.name.endsWith("-n.jpg"))
        .map((t) => t.name.split("/").pop())
        .sort(),
    );
    console.log(level, normals, maps);
    assert.deepEqual(
      normals,
      relief ? ["grass_leaf-n.jpg", "grassy_cobblestone-n.jpg"] : [],
    );
  };
  await inspect(0, false);
  assert.deepEqual(maps.slice().sort(), [
    "grass_leaf.jpg",
    "grassy_cobblestone.jpg",
  ]);
  for (const [name, level, relief] of [
    ["高畫質", 1, true],
    ["極致", 2, true],
    ["輕量", 3, false],
    ["高畫質", 1, true],
    ["平衡", 0, false],
  ]) {
    await tap(name);
    await inspect(level, relief);
  }
  assert.deepEqual(before, await state());
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
