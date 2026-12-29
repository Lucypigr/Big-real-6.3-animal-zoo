import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const out = process.env.OUT || "/tmp/touch42";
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
  await p.waitForFunction(() => window.lab?.frames.length > 2);
  await tap("暫停");
  await tap("存檔");
  await tap("哈斯特鷹園");
  await tap("追蹤");
  await tap("放大");
  await tap("放大");
  await tap("繼續");
  await p.waitForFunction(() => lab.world().time >= 47);
  await tap("暫停");
  const a = await state();
  assert.ok(a.animals[0].passage);
  await shot("portrait");
  await p.setViewportSize({ width: 844, height: 390 });
  await p.waitForFunction(
    () => lab.v.engine.getRenderWidth() > lab.v.engine.getRenderHeight(),
  );
  await shot("flight");
  await tap("繼續");
  await p.waitForFunction(() => lab.world().time > 96);
  await tap("暫停");
  assert.ok(!(await state()).animals[0].passage);
  await shot("landed");
  await tap("全園");
  assert.deepEqual(errors, []);
  console.log("PASS", a.time, (await state()).time);
} finally {
  await b.close();
}
