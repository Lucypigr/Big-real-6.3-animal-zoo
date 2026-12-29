import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
  });
  p.setDefaultTimeout(45000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const button = (name) => p.getByRole("button", { name, exact: true });
  const tap = async (name) => {
    console.log(name);
    await button(name).tap();
  };
  const menu = async () => {
    await tap("營運");
    await tap("自訂鏡頭");
  };
  const ready = () => p.waitForFunction(() => window.lab?.frames.length > 3);
  const shot = () =>
    p.evaluate(() => {
      const {
        alpha,
        beta,
        radius,
        target: { x, y, z },
        fov,
      } = lab.v.cam;
      return { alpha, beta, radius, x, y, z, fov };
    });
  const snap = (name) =>
    p.screenshot({ path: (process.env.OUT || "/tmp/cam027") + name + ".jpg" });
  await p.goto(process.env.URL + "/?lab&gl2");
  await ready();
  await tap("暫停");
  await tap("全園");
  await tap("放大");
  await tap("放大");
  await p.keyboard.down("w");
  await p.waitForTimeout(400);
  await p.keyboard.up("w");
  await menu();
  await tap("記錄一");
  const saved = await shot();
  await snap("save");
  await tap("全園");
  assert.notDeepEqual(await shot(), saved);
  p.once("dialog", (d) => d.dismiss());
  await tap("更新一");
  await tap("機位一");
  assert.deepEqual(await shot(), saved);
  await p.keyboard.press("t");
  await menu();
  assert.ok(await button("更新一").isDisabled());
  await tap("全園");
  assert.ok(await button("更新一").isEnabled());
  await p.reload();
  await ready();
  await p.keyboard.press("p");
  await button("繼續").waitFor();
  await p.keyboard.press("1");
  assert.deepEqual(await shot(), saved);
  await p.setViewportSize({ width: 390, height: 844 });
  await tap("全園");
  await menu();
  await tap("機位一");
  assert.deepEqual(await shot(), saved);
  await snap("portrait");
  assert.deepEqual(errors, []);
  console.log("OK", saved);
} finally {
  await b.close();
}
