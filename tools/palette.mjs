import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const out = process.env.OUT || "/tmp/palette40";
fs.mkdirSync(out, { recursive: true });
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
  p.setDefaultTimeout(90000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  const state = () => p.evaluate(() => lab.world());
  const tap = (name) => p.getByRole("button", { name, exact: true }).tap();
  const shot = (name) => p.screenshot({ path: out + "/" + name + ".jpg" });
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 3);
  await tap("暫停");
  await tap("存檔");
  await tap("二疊紀園");
  const before = await state();
  await tap("營運");
  await tap("繁育與家譜");
  await tap("異齒龍 1 · 雌 · 成年");
  assert.match(await p.locator("#family").innerText(), /體色 棕褐/);
  await tap("家譜清單");
  async function inspect() {
    await tap("異齒龍 2 · 雄 · 成年");
    assert.match(await p.locator("#family").innerText(), /體色 赭紅帆/);
    await p.waitForFunction(
      () =>
        lab.v.scene.transformNodes.some(
          (m) =>
            m.name === "actor" && m.metadata.id === 2 && m.metadata.lod === "",
        ) && lab.v.scene.isReady(),
    );
    return p.evaluate(() =>
      lab.v.scene.transformNodes
        .find((m) => m.name === "actor" && m.metadata.id === 2)
        .getChildMeshes()
        .find((m) => m.skeleton)
        .geometry.getVerticesData("color")
        .reduce((a, b) => a + b, 0),
    );
  }
  const first = await inspect();
  async function clearView() {
    const result = await p.evaluate(() => {
      const { scene: s } = lab.v;
      const hit = s
        .multiPick(
          innerWidth * 0.5,
          innerHeight * 0.305,
          (m) => m.isEnabled() && m.isVisible,
        )
        .sort((a, b) => a.distance - b.distance)[0];
      return [hit?.pickedMesh.name, !!hit?.pickedMesh.skeleton];
    });
    assert.equal(result[1], true, "鏡頭被遮擋 " + result[0]);
  }
  await clearView();
  await shot("family");
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), before);
  await tap("營運");
  await tap("繁育與家譜");
  assert.equal(await inspect(), first);
  await clearView();
  await shot("loaded");
  await tap("追蹤個體");
  await p.setViewportSize({ width: 844, height: 390 });
  await p.waitForFunction(() => lab.v.scene.isReady());
  await shot("subject");
  assert.equal(await p.evaluate(() => lab.v.cam.targetScreenOffset.y), 0);
  assert.deepEqual(errors, []);
  console.log("PASS", first);
} finally {
  await b.close();
}
