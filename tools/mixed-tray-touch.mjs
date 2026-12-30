import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/mixed114";
fs.mkdirSync(out, { recursive: true });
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
  p.setDefaultTimeout(120000);
  const tap = async (name) => {
    console.log(String(name));
    await p
      .getByRole("button", { name, exact: typeof name === "string" })
      .tap();
  };
  const state = () => p.evaluate(() => lab.world());
  const shot = async (name) => {
    assert.ok(
      await p
        .locator("section")
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    );
    await p.screenshot({ path: out + "/" + name + ".jpg" });
  };
  // Accelerate only the waits. Use the authoritative simulation for every tick.
  const advance = async (n) => {
    const w = await state();
    for (let i = 0; i < n; i++) tick(w);
    await p.evaluate((snapshot) => {
      Object.assign(lab.world(), snapshot);
    }, w);
  };
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length >= 3);
  await tap("暫停");
  await tap("存檔");
  await tap("空地新園");
  await tap("營運");
  await tap("混養管理");
  await tap("雙區演練園");
  await tap(/異齒龍與梅花鹿/);
  await tap("營運");
  await tap("補給排程");
  assert.match(await p.locator("section").innerText(), /植物／魚料/);
  await shot("menu");
  await tap("全園");
  await p.evaluate(() => {
    const { v } = lab;
    v.cam.target.copyFrom(v.position(85));
    v.cam.beta = 0.63;
    v.cam.radius = 2.4;
    v.cam.alpha = -1.18;
  });
  async function counts(plant, fish) {
    const values = await p.evaluate(async () => {
      const { v } = lab;
      await new Promise((resolve) =>
        v.scene.onAfterRenderObservable.addOnce(() => resolve()),
      );
      const bins = v.scene.meshes.filter(
        (m) =>
          ["ration", "next ration"].includes(m.name) &&
          m.parent?.position.equals(v.position(85)),
      );
      return ["植物", "魚料"].map((kind) => {
        const group = bins.filter((m) => m.metadata.kind === kind);
        const unit = group
          .find((m) => m.name === "next ration")
          .getTotalIndices();
        return group.reduce(
          (n, m) => n + (m.isEnabled() ? m.subMeshes[0].indexCount / unit : 0),
          0,
        );
      });
    });
    console.log(values);
    assert.deepEqual(values, [plant, fish]);
  }
  await counts(5, 5);
  await shot("both");
  await advance(456);
  await counts(5, 5);
  await advance(1);
  await counts(5, 4);
  await advance(151);
  await counts(5, 4);
  await advance(1);
  await counts(4, 4);
  const snapshot = await state();
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), snapshot);
  await counts(4, 4);
  assert.deepEqual(errors, []);
  console.log("PASS");
} finally {
  await b.close();
}
