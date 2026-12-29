import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
import { feedback } from "../src/reviews.ts";
import { demo, tick } from "../src/world.ts";
const out = process.env.OUT;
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
  await p.goto(process.env.URL + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 2);
  await tap("暫停");
  await tap("存檔");
  await tap("示範園");
  const report = async () => {
    await tap("營運");
    await tap("離園回饋");
  };
  await report();
  const label = p.locator("#feedback");
  assert.match(await label.innerText(), /尚無完整行程/);
  // Prepare a real, seeded visit just before the next person reaches the gate.
  const w = demo();
  while (w.reviews.length < 29 && w.time < 3000) tick(w);
  assert.equal(w.reviews.length, 29);
  await p.evaluate((w) => {
    Object.assign(lab.world(), w);
    lab.v.reset();
  }, w);
  await tap("繼續");
  await p.waitForFunction(() =>
    document.querySelector("#feedback")?.textContent.includes("最近 30 人"),
  );
  await tap("暫停");
  const before = await state();
  await p.waitForFunction(
    (t) => document.querySelector("#feedback")?.textContent === t,
    feedback(before.reviews),
  );
  await shot("portrait");
  await tap("茶屋調度");
  assert.ok(await p.locator("#teaReport").isVisible());
  await tap("存檔");
  await tap("存入甲");
  await tap("空地新園");
  await report();
  assert.match(await label.innerText(), /尚無完整行程/);
  await tap("存檔");
  await tap("載入甲");
  assert.deepEqual(await state(), before);
  await p.setViewportSize({ width: 844, height: 390 });
  await report();
  assert.equal(await label.textContent(), feedback(before.reviews));
  assert.ok(
    await p
      .locator("section")
      .evaluate((el) => el.scrollHeight <= el.clientHeight),
    "feedback requires scrolling",
  );
  await shot("landscape");
  await tap("展區客流");
  assert.ok(await p.locator("#traffic").isVisible());
  await shot("traffic");
  assert.deepEqual(await state(), before);
  assert.deepEqual(errors, []);
  console.log("PASS", before.time, feedback(before.reviews));
} finally {
  await b.close();
}
