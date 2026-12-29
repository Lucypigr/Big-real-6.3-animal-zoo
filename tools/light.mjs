import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: [
    "--no-sandbox",
    "--enable-unsafe-swiftshader",
    "--disable-dev-shm-usage",
  ],
});
try {
  const page = await browser.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true,
  });
  page.on("console", (m) => {
    if (m.type() !== "warning") console.log(m.text().slice(0, 200));
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("dialog", (d) => d.accept());
  page.setDefaultTimeout(90000);
  await page.goto((process.env.URL || "http://localhost:4173") + "/?lab&gl2");
  await page.waitForFunction(() => !!window.lab);
  const tap = async (name) => {
    await page.getByRole("button", { name, exact: true }).tap();
  };
  await tap("暫停");
  await tap("存檔");
  await tap("白腹海鵰園");
  await tap("追蹤");
  const check = async (lod, intensity, name) => {
    await page.waitForFunction(
      ({ lod, intensity }) => {
        const s = lab.v.scene;
        const actor = s.transformNodes.find(
          (m) => m.name === "actor" && m.metadata.id === 1,
        );
        const material = actor
          ?.getChildMeshes()
          .find((m) => m.skeleton)?.material;
        return (
          actor?.metadata.lod === lod &&
          material?.albedoTexture?.getSize().width === (lod ? 256 : 1024) &&
          s.environmentTexture?.isReady() &&
          Math.abs(s.environmentIntensity - intensity) < 1e-5 &&
          s.isReady()
        );
      },
      { lod, intensity },
      { timeout: 25000 },
    );
    console.log(name, lod, intensity);
    if (process.env.OUT)
      await page.screenshot({ path: process.env.OUT + "/" + name + ".jpg" });
  };
  await check("", 0.44, "day");
  await tap("縮小");
  await tap("縮小");
  await check("-mid", 0.44, "mid");
  await tap("放大");
  await tap("放大");
  await tap("暮色");
  await check("", 0.21, "dusk");
  await tap("營運");
  await tap("陣雨");
  await tap("營運");
  await check("", 0.1512, "rain");
  await tap("暮色");
  await check("", 0.3168, "shower");
  await tap("營運");
  await tap("陣雨");
  await check("", 0.44, "clear");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
