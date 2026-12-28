import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 960, height: 600 },
    hasTouch: true,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 300));
  });
  page.on("dialog", (d) => d.accept());
  await page.goto((process.env.URL || "http://localhost:4173") + "/?lab&gl2");
  await page.waitForFunction(() => window.lab?.frames.length > 5, null, {
    timeout: 90000,
  });
  const click = async (name) =>
    page.getByRole("button", { name, exact: true }).dispatchEvent("click");
  await click("暫停");
  for (const [label, file] of [
    ["示範園", "river"],
    ["二疊紀園", "sail"],
  ]) {
    await click("存檔");
    await click(label);
    await click("追蹤");
    await page.evaluate(() => {
      lab.v.cam.alpha = -Math.PI / 2;
      lab.v.cam.beta = 1.28;
      lab.v.cam.radius = 3.95;
    });
    await page.waitForTimeout(2500);
    console.log(
      file,
      await page.evaluate(() => {
        const m = lab.v.scene.meshes.find(
          (m) => m.skeleton && m.material.bumpTexture,
        );
        return [
          m?.skeleton.bones.length,
          m?.material.bumpTexture.isReady(),
          m?.material.metallicTexture.isReady(),
        ];
      }),
    );
    await page.screenshot({ path: "/tmp/" + file + "-pbr.jpg" });
    await click("全園");
  }
  console.log(errors);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
