import { chromium } from "playwright";
import profiles from "../src/salmonids.json" with { type: "json" };
import assert from "node:assert/strict";
const young = process.env.YOUNG === "1";
const out = process.env.OUT || "/tmp";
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
    page.getByRole("button", { name, exact: true }).tap();
  await click("暫停");
  for (const [name, profile] of Object.entries({
    ...profiles,
    錦鯉: { asset: "koi" },
  })) {
    const file = profile.asset,
      label = name + "池";
    await click("存檔");
    if (young) await click("示範園含幼體");
    await click(label);
    await click("追蹤");
    await page.evaluate(() => {
      lab.v.cam.alpha = -Math.PI / 2;
      lab.v.cam.beta = 1.02;
      lab.v.cam.radius = 0.86;
    });
    await page.waitForFunction(() =>
      lab.v.scene.meshes.some(
        (m) =>
          m.skeleton &&
          m.material.albedoTexture?.isReady() &&
          m.material.bumpTexture?.isReady() &&
          m.material.metallicTexture?.isReady(),
      ),
    );
    assert.equal(
      await page.evaluate(() => lab.world().animals[0].species),
      name,
    );
    await page.waitForTimeout(600);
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
    await page.screenshot({ path: out + "/" + file + "-pbr.jpg" });
    if (young) {
      await page.waitForFunction(
        () =>
          lab.v.scene.transformNodes.filter(
            (n) =>
              n.name === "actor" &&
              n.getChildMeshes().some((m) => m.skeleton && m.isEnabled()),
          ).length === 3,
      );
      const weights = await page.evaluate(() =>
        lab.v.scene.transformNodes
          .filter(
            (n) =>
              n.name === "actor" &&
              n.getChildMeshes().some((m) => m.skeleton && m.isEnabled()),
          )
          .sort((a, b) => a.metadata.id - b.metadata.id)
          .map(
            (n) =>
              n
                .getChildMeshes()
                .find((m) => m.skeleton && m.isEnabled())
                ?.morphTargetManager?.getTarget(0).influence ?? 0,
          ),
      );
      assert.deepEqual(weights, [1, 0, 0]);
      await page.evaluate(() => {
        lab.v.cam.radius = 6.4;
        lab.v.cam.beta = 0.55;
      });
    }
    await click("繼續");
    await page.waitForFunction(() => lab.world().animals[0].t > 0.14);
    await page.screenshot({ path: out + "/" + file + "-motion.jpg" });
    await click("暫停");
    await click("全園");
  }
  console.log(errors);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
