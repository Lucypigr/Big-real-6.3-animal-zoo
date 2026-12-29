import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = process.env.OUT || "/tmp/site-touch";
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
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("dialog", (d) => d.accept());
  p.setDefaultTimeout(50000);
  const tap = async (name) => {
    console.log(String(name));
    await p
      .getByRole("button", { name, exact: typeof name === "string" })
      .tap();
  };
  const state = () => p.evaluate(() => lab.world());
  const snap = (name) => p.screenshot({ path: out + "/" + name + ".jpg" });
  await p.goto(process.env.URL + "/?lab&gl2");
  await p.waitForFunction(() => window.lab?.frames.length > 3);
  await tap("暫停");
  await tap("存檔");
  await tap("空地新園");
  const point = async () => {
    await p.locator("#lessonMark").waitFor({ state: "visible" });
    const box = await p.locator("#lessonMark").boundingBox();
    await p.touchscreen.tap(box.x + box.width / 2, box.y + box.height + 14);
  };
  try {
    for (const name of [
      "營運",
      "實習手冊",
      "練習鏡頭",
      "放大",
      "營運",
      "實習手冊",
      "下一課",
      "現地指引",
    ])
      await tap(name);
    await p.locator("#lessonMark").waitFor({ state: "visible" });
    await snap("tea");
    const before = await state();
    await p.touchscreen.tap(278, 216);
    assert.deepEqual(await state(), before);
    await point();
    await p.getByRole("button", { name: "現地指引" }).waitFor();
    const placed = await state();
    assert.equal(placed.land[6].type, "茶屋");
    await tap("現地指引");
    await tap("回手冊");
    assert.deepEqual(await state(), placed);
    for (const label of ["建造", "雙狐繁育園"]) await tap(label);
    await snap("resume");
    assert.match(await p.locator("section").innerText(), /續建雙狐/);
    await tap(/興建第 1 期/);
    const built = await state();
    assert.equal(built.animals.length, 4);
    await p.setViewportSize({ width: 390, height: 844 });
    for (const label of ["營運", "實習手冊", "下一課", "下一課", "現地指引"])
      await tap(label);
    await p.locator("#lessonMark").waitFor({ state: "visible" });
    await snap("tray");
    await point();
    await p.getByRole("button", { name: "現地指引" }).waitFor();
    const fed = await state();
    assert.equal(fed.training.feed, true);
    assert.equal(fed.cash, built.cash - 35);
    assert.ok(
      fed.land.some(
        (l, i) => l.type === "食臺" && l.stock === built.land[i].stock + 10,
      ),
    );
    assert.deepEqual(errors, []);
    console.log("PASS", before.cash, placed.cash, built.cash, fed.cash);
  } catch (e) {
    console.log(errors);
    await snap("fail");
    throw e;
  }
} finally {
  await b.close();
}
