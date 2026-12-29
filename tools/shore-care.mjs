import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const out = process.env.OUT || "/tmp/shorecare";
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
  await tap("楔齒龍園");
  // Reproduce an old enclosure with only low ponds. No direct edits after setup.
  await p.evaluate(() => {
    for (const c of lab.world().land) if (c.type === "池塘") c.h = -1;
    lab.v.rebuild();
  });
  const before = await state();
  await tap("營運");
  await tap("動物清單");
  await tap("楔齒龍 1");
  await tap("照護檢查");
  const panel = p.locator("#care");
  assert.match(await panel.innerText(), /陡岸/);
  const level = p.getByRole("button", { name: /整平水岸/ });
  assert.match(await level.innerText(), /\$10/);
  await shot("before");
  await level.tap();
  await p.waitForFunction(() => lab.v.scene.isReady());
  const after = await state();
  assert.equal(after.cash, before.cash - 10);
  const changes = after.land.filter((t, i) => t.h !== before.land[i].h);
  assert.equal(changes.length, 1);
  assert.equal(changes[0].h, -1);
  assert.doesNotMatch(await panel.innerText(), /陡岸/);
  assert.equal(await level.isVisible(), false);
  await shot("after");
  await tap("定位水岸");
  assert.match(await p.locator("output").innerText(), /同高飲水岸/);
  await p.waitForFunction(
    () => lab.v.cam.radius === 8 && lab.v.scene.isReady(),
  );
  await shot("bank");
  await tap("存檔");
  await tap("存入甲");
  await p.reload();
  await p.waitForFunction(() => window.lab?.frames.length > 3);
  await tap("暫停");
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), after);
  assert.deepEqual(errors, []);
  console.log("PASS", before.cash, after.cash);
} finally {
  await b.close();
}
