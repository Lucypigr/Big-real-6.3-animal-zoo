import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import { cruisePark } from "../src/riverPark.ts";
import { fresh, tick } from "../src/world.ts";
const out = process.env.OUT || "/tmp/motors-touch";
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
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  p.setDefaultTimeout(90000);
  const tap = async (name) => {
    console.log(String(name));
    await p
      .getByRole("button", { name, exact: typeof name === "string" })
      .tap();
  };
  const state = () => p.evaluate(() => lab.world());
  const shot = async (name) => {
    assert.ok(
      await p
        .locator("section")
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    );
    await p.screenshot({ path: out + "/" + name + ".jpg" });
  };
  await p.goto((process.env.URL || "http://127.0.0.1:3000") + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length >= 3);
  await tap("暫停");

  const w = cruisePark(fresh()).world;
  w.open = true;
  for (let n = 0; n < 500 && w.boat.line.elapsed !== 29; n++) tick(w);
  assert.equal(w.boat.line.elapsed, 29);
  await tap("存檔");
  const handle = p.waitForEvent("filechooser");
  await tap("匯入");
  await (
    await handle
  ).setFiles({
    name: "cruise.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({ date: "2026-12-30", world: w })),
  });
  await p.waitForFunction(() => lab.world().boat?.line.elapsed === 29);
  await tap("營運");
  await tap("園區熱圖");
  await p.getByLabel("熱圖圖層").selectOption("噪音");
  await tap("納入交通噪音");
  assert.equal((await state()).quiet.traffic, true);
  await p.getByLabel("定位問題").selectOption("35");
  await shot("source");
  await tap("前往觀光船");
  await tap("停航召回");
  const next = await state();
  for (let n = 0; n < 160 && next.boat.line.mode === "召回"; n++) tick(next);
  assert.equal(next.boat.line.mode, "停航");
  await p.evaluate((s) => {
    const w = lab.world();
    Object.assign(w.boat.line, s.boat.line);
    Object.assign(w.boat, { ...s.boat, line: w.boat.line });
    Object.assign(w, { ...s, boat: w.boat });
  }, next);
  await tap("返回營運");
  await tap("觀光船");
  await tap("候客 6 秒");
  assert.equal((await state()).boat.line.dwell, 60);
  await tap("開放乘船");
  assert.equal((await state()).boat.line.mode, "候船");
  await shot("wait");
  assert.deepEqual(errors, []);
  console.log("PASS");
} finally {
  await b.close();
}
