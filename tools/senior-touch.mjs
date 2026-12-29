import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const out = process.env.OUT || "/tmp/age023";
fs.mkdirSync(out, { recursive: true });
const p = await b.newPage({
  viewport: { width: 844, height: 390 },
  hasTouch: true,
  isMobile: true,
});
const errors = [];
p.on("pageerror", (e) => {
  errors.push(e.message);
  console.log(e.message);
});
p.on("dialog", (d) => d.accept());
p.setDefaultTimeout(90000);
const button = (name) => p.getByRole("button", { name, exact: true });
const tap = async (name) => {
  await button(name).tap();
  console.log(name);
};
const snap = (name) => p.screenshot({ path: out + "/" + name + ".jpg" });
const state = () => p.evaluate(() => lab.world());
try {
  await p.goto((process.env.URL || "http://127.0.0.1:4193") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 2);
  await tap("暫停");
  const pick = async () => {
    await tap("營運");
    await tap("繁育與家譜");
    await tap("灣鱷 1 · 雌 · 成年");
  };
  await pick();
  await tap("啟用個體節育");
  assert.ok((await state()).animals[0].contraception);
  assert.ok(await button("與 雄 2 配對").isDisabled());
  await snap("prevent");
  await tap("存檔");
  await tap("存入乙");
  await tap("空地新園");
  await tap("存檔");
  await tap("載入乙");
  await pick();
  await tap("解除個體節育");
  assert.ok(await button("與 雄 2 配對").isEnabled());
  await tap("與 雄 2 配對");
  assert.equal((await state()).animals[0].brood.sire, 2);
  await snap("paired");
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
