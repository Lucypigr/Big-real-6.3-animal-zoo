import { demo, tick } from "../src/world.ts";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const out = process.env.OUT || "/tmp/snow151";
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
p.on("console", (m) => {
  if (m.type() === "error") {
    errors.push(m.text().slice(0, 160));
    console.log(errors.at(-1));
  }
});
const park = demo("原角龍");
park.climate = { version: 1, region: 5, seed: 1 };
const parks = [];
for (const time of [99, 200, 305]) {
  while (park.time < time) tick(park);
  parks.push(structuredClone(park));
}
const settle = () =>
  p.evaluate(async () => {
    for (let i = 0; i < 5; i++) await new Promise(requestAnimationFrame);
  });
try {
  await p.goto(process.env.URL + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 2);
  await tap("暫停");
  for (let i = 0; i < 3; i++) {
    await p.evaluate(
      (world) =>
        localStorage.setItem(
          "biosphere.1.甲",
          JSON.stringify({ world, date: "2026-12-30" }),
        ),
      parks[i],
    );
    await tap("存檔");
    await tap("載入甲");
    await settle();
    assert.deepEqual((await state()).climate, parks[i].climate);
    await snap("day" + i);
    console.log(i, parks[i].climate);
  }
  await tap("營運");
  await tap("園區氣象");
  assert.match(
    await p.locator("section").innerText(),
    /草地積雪 · 覆雪 · 緩慢消退/,
  );
  await snap("report");
  await tap("停止四季循環");
  await tap("返回營運");
  await tap("營運");
  await settle();
  assert.equal((await state()).climate, undefined);
  await snap("off");
  await tap("存檔");
  await tap("載入甲");
  await tap("營運");
  await tap("降雨 90 秒");
  await tap("園區氣象");
  assert.match(await p.locator("section").innerText(), /消融中/);
  await tap("返回營運");
  await tap("營運");
  await tap("繼續");
  await p.waitForFunction(() => lab.world().time >= 405);
  await tap("暫停");
  const melted = await state();
  assert.ok(melted.rainUntil > melted.time);
  assert.equal(melted.climate.snow, undefined);
  await snap("melt");
  console.log("融雪", melted.time);
  assert.deepEqual(errors, []);
  console.log("PASS");
} finally {
  await b.close();
}
