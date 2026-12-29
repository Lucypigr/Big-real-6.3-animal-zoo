import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const out = process.env.OUT || "/tmp/pond-space";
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
  await p.waitForFunction(() => window.lab?.frames.length > 3);
  await tap("暫停");
  for (const wide of [false, true]) {
    await tap("存檔");
    await tap("玻璃梭鱸" + (wide ? "繁育池" : "池"));
    const before = await state();
    await tap("營運");
    await tap("繁育與家譜");
    await tap("玻璃梭鱸 1 · 雌 · 成年");
    const status = p.locator("#brood");
    const mate = p.getByRole("button", { name: "與 雄 2 配對", exact: true });
    assert.equal(await mate.isEnabled(), wide);
    assert.match(await status.innerText(), /含幼體成年需 16 格/);
    await status.scrollIntoViewIfNeeded();
    if (!wide) {
      assert.match(await status.innerText(), /擴充 7 格/);
      await shot("gap");
    } else {
      await tap("與 雄 2 配對");
      assert.ok((await state()).animals[0].brood);
      assert.match(await status.innerText(), /計畫預留.*需 16 格/);
      await status.scrollIntoViewIfNeeded();
      await shot("reserved");
      await tap("取消配對");
      assert.match(await status.innerText(), /新增幼體預估/);
    }
    assert.deepEqual(await state(), before);
  }
  assert.deepEqual(errors, []);
  console.log("PASS breeding forecast and release");
} finally {
  await b.close();
}
