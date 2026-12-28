// Diagnostic isolation only. Never use sub-scene timings as gameplay FPS.
import { chromium } from "playwright";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({ viewport: { width: 800, height: 500 } });
  page.on("pageerror", (e) => console.error(e.message));
  await page.goto(
    (process.env.URL || "http://localhost:4173") + "/?lab&gl2&fullrender",
  );
  await page.waitForFunction(() => window.lab?.frames.length > 5, null, {
    timeout: 90000,
  });
  if (process.env.TRACK) {
    await page.locator("#pause").dispatchEvent("click");
    await page.locator("#track").dispatchEvent("click");
    await page.waitForTimeout(2000);
  }
  console.log(
    await page.evaluate(async () => {
      const { scene, engine } = lab.v;
      engine.stopRenderLoop();
      const groups = {
        background: (m) => m.name === "tree" && !m.parent,
        people: (m) => m.name.startsWith("visitor"),
        trees: (m) =>
          m.name === "tree" || m.name === "canopy" || m.instances?.length > 30,
        grass: (m) => m.name === "rush",
        animals: (m) => !!m.skeleton,
        ground: (m) => m.name === "forest floor" || m.name === "plot",
      };
      const report = {};
      for (const [label, test] of Object.entries({
        full: () => false,
        ...groups,
        all: () => true,
      })) {
        const objects = scene.meshes.filter((m) => test(m) && m.isVisible);
        objects.forEach((m) => (m.isVisible = false));
        const ms = [];
        for (let i = 0; i < 7; i++) {
          const start = performance.now();
          engine.beginFrame();
          scene.render();
          engine.endFrame();
          await engine.readPixels(0, 0, 1, 1);
          if (i > 1) ms.push(performance.now() - start);
        }
        report[label] = {
          count: objects.length,
          triangles: scene.getActiveIndices() / 3,
          median: ms.sort((a, b) => a - b)[2],
        };
        objects.forEach((m) => (m.isVisible = true));
      }
      return report;
    }),
  );
} finally {
  await browser.close();
}
