import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const out = process.env.OUT || "/tmp/population";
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
  const tap = (name) => (
    console.log(name),
    p.getByRole("button", { name, exact: true }).tap()
  );
  const shot = (name) => p.screenshot({ path: out + "/" + name + ".jpg" });
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 3);
  await tap("暫停");
  await tap("存檔");
  await tap("二疊紀園");
  const capacity = async (label) => {
    await tap("營運");
    await tap("繁育與家譜");
    await tap("族群上限");
    await tap("異齒龍 · " + label);
  };
  const pair = async () => {
    await tap("返回家譜");
    await tap("異齒龍 1 · 雌 · 成年");
    return p.getByRole("button", { name: "與 雄 2 配對", exact: true });
  };
  await capacity("2 / 不限");
  await tap("依現況封頂");
  assert.equal((await state()).limits.異齒龍, 2);
  assert.ok(await (await pair()).isDisabled());
  assert.match(await p.locator("#brood").innerText(), /族群上限/);
  await p.locator("#brood").scrollIntoViewIfNeeded();
  await shot("blocked");
  await capacity("2 / 2");
  await tap("增加一隻");
  await (await pair()).tap();
  const paired = await state();
  assert.equal(paired.animals[0].brood.sire, 2);
  await tap("存檔");
  await tap("存入甲");
  await tap("載入甲");
  assert.deepEqual(await state(), paired);
  await capacity("3 / 3");
  await tap("減少一隻");
  assert.equal((await state()).limits.異齒龍, 3);
  assert.match(await p.locator("#family").innerText(), /至少需 3/);
  await shot("reserved");
  await tap("解除上限");
  assert.equal((await state()).limits, undefined);
  assert.deepEqual(errors, []);
  console.log("PASS");
} finally {
  await b.close();
}
