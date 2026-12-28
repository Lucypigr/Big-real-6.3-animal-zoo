import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true,
    ...(process.env.FILM
      ? {
          recordVideo: {
            dir: "/tmp/zoo-film",
            size: { width: 844, height: 390 },
          },
        }
      : {}),
  });
  page.setDefaultTimeout(90000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("dialog", (d) => d.accept());
  await page.goto((process.env.URL || "http://localhost:4173") + "/?gl2&lab");
  await page.waitForFunction(() => window.lab?.frames.length > 3);
  const tap = async (name) =>
    page.getByRole("button", { name, exact: true }).tap();
  await tap("暫停");
  await tap("存檔");
  await tap("錦鯉池");
  await tap("追蹤");
  const report = () =>
    page.evaluate(() => {
      const actor = lab.v.scene.transformNodes.find(
        (n) => n.name === "actor" && n.metadata.id === 1,
      );
      const mesh = actor.getChildMeshes().find((m) => m.skeleton);
      return [
        actor.metadata.lod,
        mesh?.skeleton?.bones.length,
        lab.world().time,
        lab.world().animals[0].action,
      ];
    });
  await page.waitForFunction(() =>
    lab.v.scene.transformNodes.some(
      (n) => n.name === "actor" && n.metadata.id === 1 && n.metadata.lod === "",
    ),
  );
  await page.waitForTimeout(1800);
  console.log(await report());
  await page.screenshot({ path: "/tmp/koi-rest.jpg" });
  await tap("繼續");
  await page.waitForFunction(() => lab.world().animals[0].action === "進食");
  await page.waitForTimeout(1200);
  console.log(await report());
  await page.screenshot({ path: "/tmp/koi-meal.jpg" });
  await page.waitForFunction(() => lab.world().animals[0].t > 0.12);
  console.log(await report());
  await page.screenshot({ path: "/tmp/koi-swim.jpg" });
  await tap("全園");
  await page.waitForFunction(
    () => lab.v.cam.radius === 46 && Math.abs(lab.v.cam.beta - 0.67) < 0.0001,
  );
  assert.deepEqual(
    await page.evaluate(() => lab.v.cam.target.asArray()),
    [0, 0, -3],
  );
  await page.waitForFunction(
    () => lab.world().sales > 0 && lab.world().views > 0,
  );
  await tap("暫停");
  const w = await page.evaluate(() => lab.world());
  await page.screenshot({ path: "/tmp/koi-full.jpg" });
  await tap("存檔");
  await tap("存入乙");
  await page.reload();
  await page.waitForFunction(() => window.lab?.frames.length > 3);
  await tap("暫停");
  await tap("存檔");
  await tap("載入乙");
  assert.deepEqual(await page.evaluate(() => lab.world()), w);
  assert.deepEqual(errors, []);
  if (process.env.FILM) {
    await page.close();
    await page.video().saveAs("/tmp/koi.webm");
  }
  console.log("PASS", w.time, w.views, w.sales, w.animals.length);
} finally {
  await browser.close();
}
