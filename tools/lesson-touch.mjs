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
  const wing = process.argv.includes("--wing");
  const small = wing || process.argv.includes("--starter");
  if (small && !wing) {
    await tap("新遊戲");
    await tap("沙盒");
    await tap("雨冠盆地");
    await p.getByLabel("地圖種子").fill("27");
    await tap("建立新園");
    await tap("返回營運");
  } else await tap("空地新園");
  const button = wing ? "側翼小園" : "小園逐格";
  const steps = wing ? 30 : 26;
  if (wing) {
    const { edit } = await import("../src/world.ts");
    const w = await state();
    assert.equal(edit(w, 37, "林木"), "");
    await p.evaluate((w) => Object.assign(lab.world(), w), w);
    await tap("營運");
  }
  const point = async () => {
    await p.locator("#lessonMark").waitFor({ state: "visible" });
    const box = await p.locator("#lessonMark").boundingBox();
    await p.touchscreen.tap(box.x + box.width / 2, box.y + box.height + 14);
  };
  try {
    if (small) {
      for (const name of [
        "實習手冊",
        "練習鏡頭",
        "放大",
        "營運",
        "實習手冊",
        "下一課",
      ])
        await tap(name);
      const before = await state();
      if (!wing) assert.equal(before.expedition.region, 2);
      await tap(wing ? "小園逐格" : "現地指引");
      assert.match(
        await p.locator("#lessonCard").innerText(),
        wing ? /入口受阻/ : /已有設施/,
      );
      await tap("回手冊");
      await tap(button);
      await tap("回手冊");
      assert.deepEqual(await state(), before);
      const hand = p.getByRole("button", { name: "現地指引", exact: true });
      for (let i = 0; i < steps; i++) {
        if (i === (wing ? 8 : 4)) await tap("下一課");
        if (i === 6) await p.setViewportSize({ width: 390, height: 844 });
        await tap(button);
        await p.locator("#lessonMark").waitFor({ state: "visible" });
        assert.match(
          await p.locator("#lessonCard").innerText(),
          new RegExp("餘 " + (steps - i) + " 步"),
        );
        if ([0, 6, steps - 1].includes(i)) {
          await p.waitForFunction(
            () => {
              const box = (s) =>
                document.querySelector(s).getBoundingClientRect();
              return (
                box("#lessonCard").bottom < box("output").top &&
                box("#lessonMark").top > box("#lessonCard").bottom
              );
            },
            null,
            { timeout: 5000 },
          );
          await snap("step" + i);
        }
        await point();
        await hand.waitFor({ timeout: 12000 });
      }
      const done = await state();
      assert.equal(done.cash, before.cash - (wing ? 2105 : 2025));
      assert.equal(done.animals[0].species, "赤狐");
      for (const [j, c] of before.land.entries())
        if (c.type !== "草地") assert.deepEqual(done.land[j], c);
      await tap("下一課");
      await tap("現地指引");
      await p.locator("#lessonMark").waitFor({ state: "visible" });
      await point();
      await hand.waitFor();
      assert.equal((await state()).training.feed, true);
      await snap("fed");
      assert.deepEqual(errors, []);
      console.log("PASS", done.cash);
    } else {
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
    }
  } catch (e) {
    console.log(errors);
    await snap("fail");
    throw e;
  }
} finally {
  await b.close();
}
